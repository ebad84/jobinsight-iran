import { ScraperConfig } from '../types/jobs';
import { TOPIC_MAP } from '../data/pdfTopics';

export interface GeneratedFile {
  filename: string;
  labelFa: string;
  language: 'python' | 'text' | 'markdown';
  descriptionFa: string;
  content: string;
}

export function buildSearchKeywords(config: ScraperConfig): string[] {
  const kwSet = new Set<string>();
  for (const tid of config.selectedTopics) {
    const cluster = TOPIC_MAP[tid];
    if (!cluster) continue;
    // Pick top high-signal keywords per topic to keep crawl fast and focused
    cluster.searchKeywordsEn.slice(0, 4).forEach((k) => kwSet.add(k));
    cluster.searchKeywordsFa.slice(0, 2).forEach((k) => kwSet.add(k));
  }
  config.customKeywords
    .map((k) => k.trim())
    .filter(Boolean)
    .forEach((k) => kwSet.add(k));

  return Array.from(kwSet);
}

export function generatePythonProject(config: ScraperConfig): GeneratedFile[] {
  const keywords = buildSearchKeywords(config);
  const pyKeywordsList = keywords.map((k) => `    ${JSON.stringify(k)},`).join('\n');

  const loginScript = `#!/usr/bin/env python3
"""
Step 1: Interactive Authenticated Login for JobVision (jobvision.ir)
--------------------------------------------------------------------
Opens a real Chromium browser via Playwright so you can sign in safely
using your mobile number + SMS OTP (or password) without storing any
credentials in source code.

Automatically saves:
  1. auth/storage_state.json  (browser cookies + localStorage)
  2. auth/token.json          (captured Bearer token from candidateapi.jobvision.ir)
"""

import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

AUTH_DIR = Path("auth")
STORAGE_FILE = AUTH_DIR / "storage_state.json"
TOKEN_FILE = AUTH_DIR / "token.json"


def main() -> None:
    AUTH_DIR.mkdir(parents=True, exist_ok=True)
    captured_token: dict[str, str] = {"authorization": ""}

    print("=== ورود امن به حساب کاربری جاب‌ویژن ===")
    print("مرورگر باز می‌شود. با شماره موبایل و کد تایید (OTP) وارد شوید.")
    print("پس از ورود موفق و مشاهده صفحه آگهی‌ها، در ترمینال کلید Enter را بزنید.\\n")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False)
        context = browser.new_context(
            locale="fa-IR",
            viewport={"width": 1366, "height": 860},
        )
        page = context.new_page()

        # Intercept outgoing API headers to capture the active Bearer token
        def handle_request(request):
            if "jobvision.ir" in request.url:
                auth_header = request.headers.get("authorization") or request.headers.get("Authorization")
                if auth_header and auth_header.lower().startswith("bearer "):
                    captured_token["authorization"] = auth_header

        page.on("request", handle_request)

        page.goto("https://jobvision.ir/jobs", wait_until="domcontentloaded")
        input(">>> بعد از تکمیل لاگین در مرورگر، اینتر (Enter) بزنید... ")

        # Trigger one authenticated page reload to guarantee Bearer capture
        page.goto("https://jobvision.ir/jobs?keyword=LLM", wait_until="networkidle")
        page.wait_for_timeout(2000)

        # Fallback: inspect localStorage if token was stored client-side
        if not captured_token["authorization"]:
            ls_dump = page.evaluate("() => ({ ...window.localStorage })")
            for k, v in ls_dump.items():
                if isinstance(v, str) and ("token" in k.lower() or v.startswith("eyJ")):
                    token_val = v.strip('"')
                    if token_val.startswith("eyJ"):
                        captured_token["authorization"] = f"Bearer {token_val}"
                        break

        context.storage_state(path=str(STORAGE_FILE))
        with open(TOKEN_FILE, "w", encoding="utf-8") as f:
            json.dump(captured_token, f, ensure_ascii=False, indent=2)

        browser.close()

    print(f"\\n[OK] نشست مرورگر ذخیره شد: {STORAGE_FILE}")
    if captured_token["authorization"]:
        print(f"[OK] توکن احراز هویت (Bearer) استخراج و ذخیره شد: {TOKEN_FILE}")
    else:
        print("[WARN] هدر Bearer دیده نشد؛ کوکی‌های storage_state.json برای Playwright آماده هستند.")


if __name__ == "__main__":
    main()
`;

  const scraperScript = `#!/usr/bin/env python3
"""
Step 2: JobVision AI / LLM / RAG / Fine-tuning Job Collector
------------------------------------------------------------
Configured for:
  - Strategy: ${config.fetchStrategy === 'curl_cffi_api' ? 'Direct API via curl_cffi (Chrome TLS) + Playwright fallback' : 'Playwright Network Interception (Zero-fragility XHR capture)'}
  - Lookback window: ${config.lookbackDays} days (merges with existing archive to build 3-month history)
  - Max pages per keyword: ${config.maxPagesPerKeyword}
  - Request delay: ${config.delaySeconds}s (randomized jitter to respect rate limits)

Outputs (directly uploadable to the Web Analytics Dashboard):
  - output/jobs_dataset.json
  - output/jobs_dataset.csv
"""

from __future__ import annotations

import csv
import json
import random
import re
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from curl_cffi import requests as cffi_requests
from playwright.sync_api import sync_playwright

# --- User Configuration (Synced with PDF Presentation Topics) ---
KEYWORDS: list[str] = [
${pyKeywordsList}
]

LOOKBACK_DAYS = ${config.lookbackDays}
MAX_PAGES_PER_KEYWORD = ${config.maxPagesPerKeyword}
BASE_DELAY_SECONDS = ${config.delaySeconds}
ONLY_WITH_SALARY = ${config.onlyWithSalary ? 'True' : 'False'}
PREFERRED_STRATEGY = ${JSON.stringify(config.fetchStrategy)}

AUTH_TOKEN_FILE = Path("auth/token.json")
STORAGE_STATE_FILE = Path("auth/storage_state.json")
OUTPUT_DIR = Path("output")
JSON_OUT = OUTPUT_DIR / "jobs_dataset.json"
CSV_OUT = OUTPUT_DIR / "jobs_dataset.csv"

JOBPOST_LIST_API = "https://candidateapi.jobvision.ir/api/v1/JobPost/List"
JOBPOST_DETAIL_API = "https://candidateapi.jobvision.ir/api/v1/JobPost/GetDetail"

PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def to_en_digits(text: str) -> str:
    return text.translate(PERSIAN_DIGITS)


def parse_salary_million_toman(salary_text: str) -> tuple[int | None, int | None]:
    if not salary_text:
        return None, None
    clean = to_en_digits(salary_text).replace(",", "")
    numbers = [float(m) for m in re.findall(r"\\d+(?:\\.\\d+)?", clean)]
    if not numbers:
        return None, None

    normalized: list[int] = []
    for n in numbers:
        if n >= 100_000_000:      # Rial -> Million Toman
            val = round(n / 10_000_000)
        elif n >= 1_000_000:      # Toman -> Million Toman
            val = round(n / 1_000_000)
        else:
            val = round(n)
        if 8 <= val <= 450:
            normalized.append(val)

    if not normalized:
        return None, None
    if len(normalized) == 1:
        return normalized[0], normalized[0]
    return min(normalized), max(normalized)


def normalize_seniority(raw: str, title: str) -> str:
    combined = f"{raw} {title}".lower()
    if any(k in combined for k in ["lead", "head", "architect", "مدیر", "سرپرست", "معمار"]):
        return "Lead"
    if any(k in combined for k in ["senior", "ارشد", "سینیور", "خبره"]):
        return "Senior"
    if any(k in combined for k in ["junior", "intern", "کارآموز", "جونیور", "تازه‌کار"]):
        return "Junior"
    return "Mid"


def normalize_work_mode(item: dict[str, Any]) -> str:
    if item.get("isRemote") or item.get("remote"):
        return "دورکاری"
    wt = str(item.get("workType") or item.get("workTypes") or "").lower()
    if "remote" in wt or "دورکار" in wt:
        return "دورکاری"
    if "hybrid" in wt or "ترکیب" in wt:
        return "ترکیبی"
    return "حضوری"


def parse_activation_date(raw_item: dict[str, Any]) -> tuple[str, int]:
    now = datetime.now(timezone.utc)
    act = raw_item.get("activationTime") or {}
    date_str = act.get("date") if isinstance(act, dict) else str(act)
    beautify = act.get("beautifyFa", "") if isinstance(act, dict) else ""

    if date_str:
        try:
            dt = datetime.fromisoformat(str(date_str).replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            days_ago = max(0, (now - dt).days)
            return dt.strftime("%Y-%m-%d"), days_ago
        except ValueError:
            pass

    en_b = to_en_digits(str(beautify))
    m_day = re.search(r"(\\d+)\\s*روز", en_b)
    if m_day:
        d = int(m_day.group(1))
        return (now - timedelta(days=d)).strftime("%Y-%m-%d"), d
    m_week = re.search(r"(\\d+)\\s*هفته", en_b)
    if m_week:
        d = int(m_week.group(1)) * 7
        return (now - timedelta(days=d)).strftime("%Y-%m-%d"), d
    m_month = re.search(r"(\\d+)\\s*ماه", en_b)
    if m_month:
        d = int(m_month.group(1)) * 30
        return (now - timedelta(days=d)).strftime("%Y-%m-%d"), d

    return now.strftime("%Y-%m-%d"), 0


def normalize_job_post(raw: dict[str, Any], matched_keyword: str) -> dict[str, Any]:
    job_id = str(raw.get("id") or raw.get("jobPostId") or "")
    title = str(raw.get("rawTitle") or raw.get("title") or "موقعیت هوش مصنوعی").strip()

    company_obj = raw.get("company") or {}
    company = (
        company_obj.get("nameFa")
        or company_obj.get("nameEn")
        or raw.get("companyName")
        or "نامشخص"
    )

    loc = raw.get("location") or {}
    city_obj = loc.get("city") or {}
    city = city_obj.get("titleFa") or loc.get("cityName") or "تهران"

    salary_obj = raw.get("salary") or {}
    salary_text = (
        salary_obj.get("titleFa")
        if isinstance(salary_obj, dict)
        else str(salary_obj or "")
    )
    sal_min, sal_max = parse_salary_million_toman(salary_text or "")

    posted_date, days_ago = parse_activation_date(raw)

    raw_tags = raw.get("tags") or raw.get("softwareSkills") or []
    skills: list[str] = []
    for t in raw_tags:
        if isinstance(t, str):
            skills.append(t)
        elif isinstance(t, dict) and (t.get("titleFa") or t.get("titleEn")):
            skills.append(str(t.get("titleEn") or t.get("titleFa")))
    if matched_keyword not in skills:
        skills.append(matched_keyword)

    return {
        "id": job_id,
        "title": title,
        "company": company,
        "board": "JobVision",
        "city": city,
        "workMode": normalize_work_mode(raw),
        "seniority": normalize_seniority(str(raw.get("seniorityLevel") or ""), title),
        "salaryMinM": sal_min,
        "salaryMaxM": sal_max,
        "salaryRawText": salary_text or "توافقی",
        "postedDate": posted_date,
        "daysAgo": days_ago,
        "skills": list(dict.fromkeys(skills)),
        "url": f"https://jobvision.ir/jobs/{job_id}" if job_id else "https://jobvision.ir/jobs",
        "summary": str(raw.get("rawDescription") or raw.get("description") or "")[:320],
        "scrapedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


def load_bearer_token() -> str:
    if AUTH_TOKEN_FILE.exists():
        data = json.loads(AUTH_TOKEN_FILE.read_text(encoding="utf-8"))
        return data.get("authorization", "")
    return ""


def fetch_via_curl_cffi(keyword: str, page: int, bearer: str) -> list[dict[str, Any]]:
    headers = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        "Origin": "https://jobvision.ir",
        "Referer": "https://jobvision.ir/jobs",
        "Accept-Language": "fa-IR,fa;q=0.9,en;q=0.8",
    }
    if bearer:
        headers["Authorization"] = bearer

    payload = {
        "keyword": keyword,
        "pageSize": 30,
        "requestedPage": page,
        "sortBy": 1,  # 1 = newest first
        "hasSalary": ONLY_WITH_SALARY if ONLY_WITH_SALARY else None,
    }

    resp = cffi_requests.post(
        JOBPOST_LIST_API,
        headers=headers,
        json=payload,
        impersonate="chrome124",
        timeout=20,
    )
    resp.raise_for_status()
    body = resp.json()
    return body.get("data", {}).get("jobPosts", []) or body.get("jobPosts", [])


def fetch_via_playwright_intercept(keywords: list[str]) -> list[tuple[dict[str, Any], str]]:
    """
    Opens JobVision using the saved authenticated session and captures
    live XHR JSON responses from candidateapi.jobvision.ir automatically.
    """
    collected: list[tuple[dict[str, Any], str]] = []
    if not STORAGE_STATE_FILE.exists():
        raise FileNotFoundError(
            "فایل auth/storage_state.json پیدا نشد. ابتدا اسکریپت 01_jobvision_login.py را اجرا کنید."
        )

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            storage_state=str(STORAGE_STATE_FILE),
            locale="fa-IR",
        )
        page = context.new_page()
        current_kw = ""

        def on_response(response):
            if "jobpost/list" in response.url.lower() and response.status == 200:
                try:
                    data = response.json()
                    posts = data.get("data", {}).get("jobPosts", []) or []
                    for post in posts:
                        collected.append((post, current_kw))
                except Exception:
                    pass

        page.on("response", on_response)

        for kw in keywords:
            current_kw = kw
            for pg in range(1, MAX_PAGES_PER_KEYWORD + 1):
                url = f"https://jobvision.ir/jobs?keyword={kw}&page={pg}&sort=1"
                print(f"[Playwright] Fetching: {kw} (page {pg})")
                page.goto(url, wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(int(BASE_DELAY_SECONDS * 1000))

        browser.close()

    return collected


def load_existing_archive() -> dict[str, dict[str, Any]]:
    """Merges new scrapes with previous runs so you build a complete 90-day archive."""
    if not JSON_OUT.exists():
        return {}
    try:
        items = json.loads(JSON_OUT.read_text(encoding="utf-8"))
        return {str(item["id"]): item for item in items if item.get("id")}
    except Exception:
        return {}


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    archive = load_existing_archive()
    bearer = load_bearer_token()

    print(f"شروع جمع‌آوری داده‌های جاب‌ویژن برای {len(KEYWORDS)} کلیدواژه...")
    raw_pairs: list[tuple[dict[str, Any], str]] = []

    if PREFERRED_STRATEGY == "curl_cffi_api":
        api_failed = False
        for kw in KEYWORDS:
            for pg in range(1, MAX_PAGES_PER_KEYWORD + 1):
                try:
                    posts = fetch_via_curl_cffi(kw, pg, bearer)
                    print(f"[API] {kw} | page {pg} -> {len(posts)} jobs")
                    for post in posts:
                        raw_pairs.append((post, kw))
                    if len(posts) < 30:
                        break
                    time.sleep(BASE_DELAY_SECONDS + random.uniform(0.4, 1.4))
                except Exception as exc:
                    print(f"[WARN] خطای API برای '{kw}': {exc}")
                    api_failed = True
                    break
            if api_failed:
                break

        if api_failed and not raw_pairs:
            print("تغییر خودکار به روش Playwright Network Interception...")
            raw_pairs = fetch_via_playwright_intercept(KEYWORDS)
    else:
        raw_pairs = fetch_via_playwright_intercept(KEYWORDS)

    # Deduplicate and filter by lookback window
    for raw_post, kw in raw_pairs:
        norm = normalize_job_post(raw_post, kw)
        if not norm["id"]:
            continue
        if norm["daysAgo"] > LOOKBACK_DAYS:
            continue
        if ONLY_WITH_SALARY and norm["salaryMinM"] is None:
            continue

        if norm["id"] in archive:
            merged_skills = list(dict.fromkeys(archive[norm["id"]].get("skills", []) + norm["skills"]))
            archive[norm["id"]].update(norm)
            archive[norm["id"]]["skills"] = merged_skills
        else:
            archive[norm["id"]] = norm

    # Recompute daysAgo for older archived records relative to today
    today = datetime.now(timezone.utc)
    final_records: list[dict[str, Any]] = []
    for rec in archive.values():
        try:
            dt = datetime.strptime(rec["postedDate"], "%Y-%m-%d").replace(tzinfo=timezone.utc)
            rec["daysAgo"] = max(0, (today - dt).days)
        except Exception:
            pass
        if rec["daysAgo"] <= 95:
            final_records.append(rec)

    final_records.sort(key=lambda r: r.get("daysAgo", 999))

    JSON_OUT.write_text(json.dumps(final_records, ensure_ascii=False, indent=2), encoding="utf-8")

    # Export clean UTF-8-SIG CSV for Excel & Pandas
    fieldnames = [
        "id", "title", "company", "board", "city", "workMode", "seniority",
        "salaryMinM", "salaryMaxM", "salaryRawText", "postedDate", "daysAgo",
        "skills", "url", "summary",
    ]
    with open(CSV_OUT, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for rec in final_records:
            row = {k: rec.get(k, "") for k in fieldnames}
            row["skills"] = "; ".join(rec.get("skills", []))
            writer.writerow(row)

    print(f"\\n[DONE] مجموع {len(final_records)} موقعیت یکتا ذخیره شد:")
    print(f"  - JSON (آماده بارگذاری در داشبورد وب): {JSON_OUT}")
    print(f"  - CSV  (آماده اکسل و پانداس):         {CSV_OUT}")


if __name__ == "__main__":
    main()
`;

  const analyzerScript = `#!/usr/bin/env python3
"""
Step 3: 1-Week, 1-Month & 3-Month Market & Salary Analyzer
----------------------------------------------------------
Reads output/jobs_dataset.json and generates:
  1. Console summary for 7d, 30d, and 90d rolling windows
  2. Salary percentiles (P25, Median, P75, Mean in Million Toman) by Seniority
  3. Skill demand & salary premium across PDF topics (LLM, RAG, Fine-tuning, Agentic AI)
  4. output/market_report.xlsx (multi-sheet Excel workbook)
"""

from pathlib import Path
import json
import pandas as pd

INPUT_JSON = Path("output/jobs_dataset.json")
EXCEL_OUT = Path("output/market_report.xlsx")

TOPIC_KEYWORDS = {
    "LLM / Transformer": ["llm", "transformer", "nlp", "genai", "مدل زبانی"],
    "RAG / Vector DB": ["rag", "langchain", "llamaindex", "milvus", "chroma", "pinecone", "qdrant", "embedding"],
    "Fine-tuning / LoRA": ["fine-tuning", "finetuning", "lora", "qlora", "peft", "unsloth", "فاین تیون"],
    "Agentic AI": ["agent", "langgraph", "crewai", "autogen", "mcp", "ایجنت"],
    "Multimodal / GraphRAG": ["multimodal", "graphrag", "vlm", "neo4j", "whisper", "ocr"],
    "SLM / Edge AI": ["slm", "edge", "quantization", "gguf", "onnx", "ollama", "tensorrt"],
}


def compute_window_summary(df: pd.DataFrame, days: int, label: str) -> dict:
    sub = df[df["daysAgo"] <= days]
    sal = sub["salaryMidM"].dropna()
    return {
        "بازه زمانی": label,
        "تعداد آگهی": len(sub),
        "میانگین روزانه": round(len(sub) / days, 2),
        "آگهی با حقوق اعلامی": len(sal),
        "نرخ شفافیت حقوق (%)": round((len(sal) / len(sub) * 100), 1) if len(sub) else 0,
        "چارک ۲۵٪ حقوق (م.ت)": round(sal.quantile(0.25), 1) if len(sal) else None,
        "میانه حقوق (م.ت)": round(sal.median(), 1) if len(sal) else None,
        "چارک ۷۵٪ حقوق (م.ت)": round(sal.quantile(0.75), 1) if len(sal) else None,
        "سهم دورکاری/ترکیبی (%)": round(
            (sub["workMode"].isin(["دورکاری", "ترکیبی"]).mean() * 100), 1
        ) if len(sub) else 0,
    }


def main() -> None:
    if not INPUT_JSON.exists():
        raise FileNotFoundError("ابتدا اسکریپت 02_jobvision_scraper.py را اجرا کنید.")

    records = json.loads(INPUT_JSON.read_text(encoding="utf-8"))
    df = pd.DataFrame(records)
    df["salaryMidM"] = df[["salaryMinM", "salaryMaxM"]].mean(axis=1)
    df["full_text"] = (
        df["title"].fillna("") + " " + df["summary"].fillna("") + " " +
        df["skills"].apply(lambda s: " ".join(s) if isinstance(s, list) else str(s))
    ).str.lower()

    # 1. Rolling Windows (1 Week, 1 Month, 3 Months)
    windows_df = pd.DataFrame([
        compute_window_summary(df, 7, "۷ روز اخیر (۱ هفته)"),
        compute_window_summary(df, 30, "۳۰ روز اخیر (۱ ماه)"),
        compute_window_summary(df, 90, "۹۰ روز اخیر (۳ ماه)"),
    ])

    # 2. Seniority Breakdown (90d)
    seniority_df = (
        df.groupby("seniority")
        .agg(
            count=("id", "count"),
            with_salary=("salaryMidM", lambda s: s.notna().sum()),
            min_salary_m=("salaryMinM", "min"),
            median_salary_m=("salaryMidM", "median"),
            max_salary_m=("salaryMaxM", "max"),
        )
        .reset_index()
    )

    # 3. PDF Topic Demand & Salary Premium
    topic_rows = []
    for topic_name, kws in TOPIC_KEYWORDS.items():
        mask = df["full_text"].apply(lambda txt: any(k in txt for k in kws))
        sub = df[mask]
        sal = sub["salaryMidM"].dropna()
        topic_rows.append({
            "موضوع ارائه": topic_name,
            "تعداد آگهی (۹۰ روز)": len(sub),
            "سهم از بازار (%)": round(len(sub) / len(df) * 100, 1) if len(df) else 0,
            "میانه حقوق (م.ت)": round(sal.median(), 1) if len(sal) else None,
        })
    topics_df = pd.DataFrame(topic_rows).sort_values("تعداد آگهی (۹۰ روز)", ascending=False)

    print("\\n=== مقایسه بازه‌های ۱ هفته، ۱ ماه و ۳ ماه ===")
    print(windows_df.to_string(index=False))
    print("\\n=== حقوق بر اساس سطح ارشدیت (میلیون تومان) ===")
    print(seniority_df.to_string(index=False))
    print("\\n=== تقاضا و حقوق مهارت‌های فایل ارائه ===")
    print(topics_df.to_string(index=False))

    with pd.ExcelWriter(EXCEL_OUT, engine="openpyxl") as writer:
        windows_df.to_excel(writer, sheet_name="Time_Windows", index=False)
        seniority_df.to_excel(writer, sheet_name="Seniority_Salary", index=False)
        topics_df.to_excel(writer, sheet_name="PDF_Topics", index=False)
        df.drop(columns=["full_text"]).to_excel(writer, sheet_name="All_Jobs", index=False)

    print(f"\\n[OK] گزارش کامل اکسل ذخیره شد: {EXCEL_OUT}")


if __name__ == "__main__":
    main()
`;

  const mcpHelperScript = `#!/usr/bin/env python3
"""
Step 4 (Bonus): Using Open-Source iran-jobs-mcp + Multi-Board Cross-Check
-------------------------------------------------------------------------
The community project 'sepehr071/iran-jobs-mcp' already wraps read-only
JobVision, Jobinja, and IranTalent queries (including jv_search,
jv_pay_stats, and jv_company) without requiring API keys.

Run MCP server locally:
    uvx iran-jobs-mcp

Or connect it inside Claude Desktop / Cursor MCP config:
{
  "mcpServers": {
    "iran-jobs": {
      "command": "uvx",
      "args": ["iran-jobs-mcp"]
    }
  }
}

Below is a lightweight Python helper to cross-check Quera Magnet AI listings
alongside JobVision for deeper engineering roles.
"""

from curl_cffi import requests as cffi_requests
from bs4 import BeautifulSoup
import json
from pathlib import Path

QUERA_AI_URLS = [
    "https://quera.org/magnet/jobs?q=LLM",
    "https://quera.org/magnet/jobs?q=RAG",
    "https://quera.org/magnet/jobs?q=AI",
]


def fetch_quera_titles() -> list[dict[str, str]]:
    results: list[dict[str, str]] = []
    seen: set[str] = set()
    for url in QUERA_AI_URLS:
        try:
            resp = cffi_requests.get(url, impersonate="chrome124", timeout=15)
            if resp.status_code != 200:
                continue
            soup = BeautifulSoup(resp.text, "html.parser")
            for a in soup.select("a[href*='/magnet/jobs/']"):
                href = a.get("href", "")
                title = a.get_text(" ", strip=True)
                if title and href and href not in seen:
                    seen.add(href)
                    results.append({
                        "board": "Quera",
                        "title": title,
                        "url": f"https://quera.org{href}" if href.startswith("/") else href,
                    })
        except Exception as exc:
            print(f"[Quera] skipped {url}: {exc}")
    return results


if __name__ == "__main__":
    items = fetch_quera_titles()
    out = Path("output/quera_crosscheck.json")
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] {len(items)} موقعیت از کوئرا استخراج شد -> {out}")
`;

  const requirementsTxt = `playwright>=1.49.0
curl-cffi>=0.7.4
pandas>=2.2.0
openpyxl>=3.1.5
beautifulsoup4>=4.12.3
`;

  const readmeMd = `# پروژه تحلیل بازار کار هوش مصنوعی ایران (جاب‌ویژن)

این بسته اسکریپت‌های پایتون برای جمع‌آوری و تحلیل موقعیت‌های شغلی مرتبط با ارائه **LLM، RAG و Fine-tuning** از جاب‌ویژن طراحی شده است.

## ۱. نصب پیش‌نیازها (Python 3.10+)

\`\`\`bash
python -m venv .venv
source .venv/bin/activate   # در ویندوز: .venv\\Scripts\\activate
pip install -r requirements.txt
playwright install chromium
\`\`\`

## ۲. لاگین امن به جاب‌ویژن (فقط یک‌بار یا زمان انقضای نشست)

\`\`\`bash
python 01_jobvision_login.py
\`\`\`
مرورگر کروم باز می‌شود؛ با شماره موبایل و کد پیامکی (OTP) وارد حساب کاربری خود شوید و سپس در ترمینال Enter بزنید. هیچ رمز عبوری در کد ذخیره نمی‌شود.

## ۳. جمع‌آوری آگهی‌ها و ساخت آرشیو ۳ ماهه

\`\`\`bash
python 02_jobvision_scraper.py
\`\`\`
خروجی در مسیر \`output/jobs_dataset.json\` و \`output/jobs_dataset.csv\` ذخیره می‌شود.
> نکته: با اجرای هفتگی این اسکریپت، آگهی‌های جدید بدون تکرار به آرشیو اضافه می‌شوند تا تحلیل **۱ هفته، ۱ ماه و ۳ ماه اخیر** شما کاملاً دقیق و مستمر باشد.

## ۴. تحلیل آماری و ساخت فایل اکسل

\`\`\`bash
python 03_analyze_market.py
\`\`\`
هم‌چنین می‌توانید فایل \`output/jobs_dataset.json\` را مستقیماً در بخش **بارگذاری فایل JSON/CSV** همین داشبورد وب آپلود کنید تا نمودارها و جدول‌ها با داده‌های واقعی شما به‌روزرسانی شوند.
`;

  return [
    {
      filename: '01_jobvision_login.py',
      labelFa: '۱. لاگین امن (Playwright)',
      language: 'python',
      descriptionFa: 'باز کردن مرورگر واقعی برای ورود با موبایل و OTP و ذخیره خودکار کوکی و Bearer Token بدون هاردکد کردن رمز.',
      content: loginScript,
    },
    {
      filename: '02_jobvision_scraper.py',
      labelFa: '۲. استخراج آگهی و حقوق',
      language: 'python',
      descriptionFa: 'جست‌وجو روی کلیدواژه‌های انتخابی فایل ارائه با curl_cffi و حالت پشتیبان Playwright، نرمال‌سازی حقوق به میلیون تومان و ذخیره JSON/CSV.',
      content: scraperScript,
    },
    {
      filename: '03_analyze_market.py',
      labelFa: '۳. تحلیل ۱ هفته / ۱ ماه / ۳ ماه',
      language: 'python',
      descriptionFa: 'محاسبه میانه و چارک‌های حقوق (P25/Median/P75)، مقایسه ۳ بازه زمانی، تحلیل مهارت‌های فایل ارائه و تولید گزارش اکسل.',
      content: analyzerScript,
    },
    {
      filename: '04_iran_jobs_mcp_helper.py',
      labelFa: '۴. اتصال MCP و کوئرا',
      language: 'python',
      descriptionFa: 'راهنمای استفاده از پروژه متن‌باز iran-jobs-mcp و اسکریپت مکمل بررسی هم‌زمان موقعیت‌های فنی در کوئرا.',
      content: mcpHelperScript,
    },
    {
      filename: 'requirements.txt',
      labelFa: 'پیش‌نیازها (requirements)',
      language: 'text',
      descriptionFa: 'کتابخانه‌های مورد نیاز پایتون برای نصب با pip.',
      content: requirementsTxt,
    },
    {
      filename: 'README.md',
      labelFa: 'راهنمای اجرا',
      language: 'markdown',
      descriptionFa: 'مراحل گام‌به‌گام نصب، لاگین، جمع‌آوری و آپلود خروجی در داشبورد.',
      content: readmeMd,
    },
  ];
}
