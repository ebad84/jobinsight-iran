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
Step 1: JobVision Auth Helper (Verified against live jobvision.ir HAR)
----------------------------------------------------------------------
IMPORTANT ARCHITECTURE FINDING:
  JobVision does NOT use cookies to authenticate API calls to
  candidateapi.jobvision.ir (the cookies on jobvision.ir are only
  Chatwoot 'cw_conversation', 'redirect_after_reg', and HAProxy 'SERVERID').

  Instead, JobVision uses OIDC / IdentityServer (account.jobvision.ir)
  with an RSA-signed JWT Bearer token (typ: at+jwt, valid ~24 hours)
  stored in browser sessionStorage (NOT localStorage!) + custom headers:
    - Authorization: Bearer <jwt>
    - Web-App-Version: 19.0.191
    - Page-Route: https://jobvision.ir/jobs
    - ngsw-bypass: true
    - clientId: <8-digit client id>

3 WAYS TO RUN THIS SCRIPT (choose the easiest one for you):
  1. From a HAR file saved in Firefox/Chrome (100% bypasses Arcaptcha!):
       python 01_jobvision_login.py --from-har jobvision.har
  2. Paste a Bearer token copied from DevTools Network tab:
       python 01_jobvision_login.py --token "Bearer eyJ..."
  3. Interactive browser login (uses Firefox by default to avoid Chrome webdriver detection):
       python 01_jobvision_login.py
"""

from __future__ import annotations

import argparse
import base64
import json
import random
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from curl_cffi import requests as cffi_requests

AUTH_DIR = Path("auth")
TOKEN_FILE = AUTH_DIR / "session_auth.json"
STORAGE_FILE = AUTH_DIR / "storage_state.json"

DEFAULT_WEB_APP_VERSION = "19.0.191"
HEADER_INFO_URL = "https://candidateapi.jobvision.ir/api/v1/Header/GetCandidateHeaderInfo"


def decode_jwt_exp(bearer: str) -> str | None:
    try:
        raw = bearer.replace("Bearer ", "").replace("bearer ", "").strip()
        payload_b64 = raw.split(".")[1]
        payload_b64 += "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(payload_b64).decode("utf-8"))
        if "exp" in payload:
            dt = datetime.fromtimestamp(int(payload["exp"]), tz=timezone.utc)
            return dt.strftime("%Y-%m-%d %H:%M:%S UTC")
    except Exception:
        pass
    return None


def verify_token(auth_data: dict[str, str]) -> bool:
    headers = {
        "Accept": "application/json, text/plain, */*",
        "Origin": "https://jobvision.ir",
        "Referer": "https://jobvision.ir/",
        "Web-App-Version": auth_data.get("web_app_version", DEFAULT_WEB_APP_VERSION),
        "Page-Route": "https://jobvision.ir/",
        "ngsw-bypass": "true",
        "Authorization": auth_data["authorization"],
    }
    try:
        resp = cffi_requests.get(HEADER_INFO_URL, headers=headers, impersonate="firefox133", timeout=15)
        if resp.status_code == 200 and resp.json().get("isSuccess"):
            print("[OK] توکن با موفقیت توسط سرور candidateapi.jobvision.ir تایید شد!")
            return True
        print(f"[WARN] پاسخ سرور تایید توکن: HTTP {resp.status_code}")
        return False
    except Exception as exc:
        print(f"[WARN] خطا در تست اتصال توکن: {exc}")
        return False


def save_auth(authorization: str, client_id: str | None = None, web_app_version: str | None = None) -> None:
    AUTH_DIR.mkdir(parents=True, exist_ok=True)
    if not authorization.lower().startswith("bearer "):
        authorization = f"Bearer {authorization.strip()}"

    auth_data = {
        "authorization": authorization.strip(),
        "client_id": client_id or str(random.randint(10_000_000, 99_999_999)),
        "web_app_version": web_app_version or DEFAULT_WEB_APP_VERSION,
        "expires_at_utc": decode_jwt_exp(authorization),
        "saved_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
    }
    TOKEN_FILE.write_text(json.dumps(auth_data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] اطلاعات احراز هویت در {TOKEN_FILE} ذخیره شد.")
    if auth_data["expires_at_utc"]:
        print(f"     زمان انقضای توکن: {auth_data['expires_at_utc']}")
    verify_token(auth_data)


def extract_from_har(har_path: str) -> None:
    p = Path(har_path)
    if not p.exists():
        raise FileNotFoundError(f"فایل HAR پیدا نشد: {har_path}")

    har = json.loads(p.read_text(encoding="utf-8"))
    entries: list[dict[str, Any]] = har.get("log", {}).get("entries", [])

    bearer = ""
    client_id = ""
    web_app_version = DEFAULT_WEB_APP_VERSION

    for entry in entries:
        req = entry.get("request", {})
        url = req.get("url", "")
        if "candidateapi.jobvision.ir" not in url:
            continue
        for h in req.get("headers", []):
            name = h.get("name", "").lower()
            val = h.get("value", "")
            if name == "authorization" and val.lower().startswith("bearer "):
                bearer = val
            elif name == "clientid" and val:
                client_id = val
            elif name == "web-app-version" and val:
                web_app_version = val

    if not bearer:
        raise ValueError("هیچ هدر Authorization: Bearer برای candidateapi.jobvision.ir داخل فایل HAR پیدا نشد.")

    save_auth(bearer, client_id=client_id or None, web_app_version=web_app_version)


def interactive_browser_login(browser_name: str = "firefox") -> None:
    from playwright.sync_api import sync_playwright

    AUTH_DIR.mkdir(parents=True, exist_ok=True)
    captured = {
        "authorization": "",
        "client_id": "",
        "web_app_version": DEFAULT_WEB_APP_VERSION,
    }

    print("=== ورود تعاملی به جاب‌ویژن ===")
    print(f"مرورگر ({browser_name}) باز می‌شود. با موبایل/رمز یا OTP وارد account.jobvision.ir شوید.")
    print("صبر کنید تا پس از ورود به صفحه jobvision.ir/jobs برگردید، سپس در ترمینال Enter بزنید.\\n")

    with sync_playwright() as p:
        if browser_name == "firefox":
            browser = p.firefox.launch(headless=False)
        else:
            browser = p.chromium.launch(
                headless=False,
                args=["--disable-blink-features=AutomationControlled"],
            )

        context = browser.new_context(locale="fa-IR", viewport={"width": 1366, "height": 860})
        page = context.new_page()

        def on_request(request):
            if "candidateapi.jobvision.ir" not in request.url:
                return
            hdrs = {k.lower(): v for k, v in request.headers.items()}
            auth = hdrs.get("authorization", "")
            if auth.lower().startswith("bearer "):
                captured["authorization"] = auth
            if hdrs.get("clientid"):
                captured["client_id"] = hdrs["clientid"]
            if hdrs.get("web-app-version"):
                captured["web_app_version"] = hdrs["web-app-version"]

        page.on("request", on_request)
        page.goto("https://jobvision.ir/jobs", wait_until="domcontentloaded", timeout=60000)

        input(">>> پس از تکمیل لاگین و باز شدن لیست شغل‌ها در مرورگر، کلید Enter را بزنید... ")

        # Trigger one lightweight API call inside the authenticated page (avoid hanging networkidle!)
        if not captured["authorization"]:
            page.goto("https://jobvision.ir/jobs", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(4000)

        # Check BOTH sessionStorage (where Angular OIDC keeps access_token!) and localStorage
        if not captured["authorization"]:
            dump = page.evaluate("""() => ({
                session: { ...window.sessionStorage },
                local: { ...window.localStorage }
            })""")
            for store in (dump.get("session", {}), dump.get("local", {})):
                for _, raw_val in store.items():
                    if not isinstance(raw_val, str):
                        continue
                    if "access_token" in raw_val:
                        try:
                            obj = json.loads(raw_val)
                            if isinstance(obj, dict) and obj.get("access_token"):
                                captured["authorization"] = f"Bearer {obj['access_token']}"
                                break
                        except Exception:
                            pass
                    if raw_val.strip('"').startswith("eyJ") and len(raw_val) > 100:
                        captured["authorization"] = f"Bearer {raw_val.strip('\"')}"
                        break
                if captured["authorization"]:
                    break

        context.storage_state(path=str(STORAGE_FILE))
        browser.close()

    if not captured["authorization"]:
        print("\\n[ERROR] توکن Bearer دریافت نشد (احتمالاً کپچا یا لاگین کامل نشده است).")
        print("راه‌حل تضمینی: در مرورگر معمولی خود (Firefox/Chrome) لاگین کنید، تب Network را باز کنید،")
        print("فایل HAR ذخیره کنید و دستور زیر را بزنید:")
        print("  python 01_jobvision_login.py --from-har jobvision.har")
        return

    save_auth(
        captured["authorization"],
        client_id=captured["client_id"] or None,
        web_app_version=captured["web_app_version"],
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="JobVision OIDC Bearer Token & Session Extractor")
    parser.add_argument("--from-har", help="استخراج خودکار توکن و clientId از فایل HAR مرورگر (بدون نیاز به لاگین مجدد)")
    parser.add_argument("--token", help="ثبت مستقیم هدر Authorization (Bearer eyJ...)")
    parser.add_argument("--browser", choices=["firefox", "chromium"], default="firefox", help="مرورگر برای لاگین تعاملی")
    args = parser.parse_args()

    if args.from_har:
        extract_from_har(args.from_har)
    elif args.token:
        save_auth(args.token)
    else:
        interactive_browser_login(browser_name=args.browser)


if __name__ == "__main__":
    main()
`;

  const scraperScript = `#!/usr/bin/env python3
"""
Step 2: JobVision AI / LLM / RAG / Fine-tuning Job Collector (v2 - HAR Verified)
--------------------------------------------------------------------------------
Uses the exact verified candidateapi.jobvision.ir/api/v1/JobPost/List contract:
  - Headers: Web-App-Version, Page-Route, ngsw-bypass, clientId, Authorization (optional)
  - Payload: {"keyword": ..., "pageSize": 30, "requestedPage": page, "sortBy": 0, "searchId": ...}
    Note: sortBy 0 = Newest, 1 = MostRelated, 2 = MostSalary
  - Response: data.jobPosts[] with exact salary.min / salary.max (Million Tomans),
    activationTime.passedDays, firstActivationTime.date, properties.isRemote,
    seniorityLevel, workType, jobCategories, benefits, and industry!

Configured for:
  - Lookback window: ${config.lookbackDays} days (deduplicates & merges into 3-month archive)
  - Max pages per keyword: ${config.maxPagesPerKeyword}
  - Request delay: ${config.delaySeconds}s
  - Fetch full descriptions via GetDetail: optional (--with-details)

Outputs (directly uploadable to the Web Analytics Dashboard):
  - output/jobs_dataset.json
  - output/jobs_dataset.csv
"""

from __future__ import annotations

import argparse
import csv
import json
import random
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from curl_cffi import requests as cffi_requests

# --- User Configuration (Synced with PDF Presentation Topics) ---
KEYWORDS: list[str] = [
${pyKeywordsList}
]

LOOKBACK_DAYS = ${config.lookbackDays}
MAX_PAGES_PER_KEYWORD = ${config.maxPagesPerKeyword}
BASE_DELAY_SECONDS = ${config.delaySeconds}
ONLY_WITH_SALARY = ${config.onlyWithSalary ? 'True' : 'False'}

AUTH_FILE = Path("auth/session_auth.json")
OUTPUT_DIR = Path("output")
JSON_OUT = OUTPUT_DIR / "jobs_dataset.json"
CSV_OUT = OUTPUT_DIR / "jobs_dataset.csv"

JOBPOST_LIST_API = "https://candidateapi.jobvision.ir/api/v1/JobPost/List"
JOBPOST_DETAIL_API = "https://candidateapi.jobvision.ir/api/v1/JobPost/GetDetail"
FILTERS_API = "https://candidateapi.jobvision.ir/api/v1/JobPost/GetAllSearchFilters"


def load_auth() -> dict[str, str]:
    if AUTH_FILE.exists():
        try:
            return json.loads(AUTH_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "authorization": "",
        "client_id": str(random.randint(10_000_000, 99_999_999)),
        "web_app_version": "19.0.191",
    }


def build_headers(auth: dict[str, str], include_bearer: bool = True) -> dict[str, str]:
    headers = {
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7",
        "Content-Type": "application/json",
        "Origin": "https://jobvision.ir",
        "Referer": "https://jobvision.ir/",
        "Web-App-Version": auth.get("web_app_version") or "19.0.191",
        "Page-Route": "https://jobvision.ir/jobs",
        "ngsw-bypass": "true",
        "clientId": auth.get("client_id") or str(random.randint(10_000_000, 99_999_999)),
    }
    if include_bearer and auth.get("authorization"):
        headers["Authorization"] = auth["authorization"]
    return headers


def normalize_seniority(raw_obj: dict[str, Any] | None, title: str) -> str:
    raw_fa = (raw_obj or {}).get("titleFa") or ""
    raw_en = (raw_obj or {}).get("titleEn") or ""
    combined = f"{raw_fa} {raw_en} {title}".lower()

    if any(k in combined for k in ["lead", "head", "architect", "manager", "مدیر", "سرپرست", "معمار"]):
        return "Lead"
    if any(k in combined for k in ["senior", "ارشد", "سینیور", "خبره"]):
        return "Senior"
    if any(k in combined for k in ["junior", "intern", "internship", "کارآموز", "جونیور", "تازه‌کار"]):
        return "Junior"
    return "Mid"


def normalize_work_mode(item: dict[str, Any]) -> str:
    props = item.get("properties") or {}
    labels_txt = " ".join(str(x) for x in (item.get("labels") or []))
    wt_txt = str((item.get("workType") or {}).get("titleFa") or "")
    combined = f"{labels_txt} {wt_txt}".lower()

    if props.get("isRemote") or "دورکاری" in combined or "remote" in combined:
        return "دورکاری"
    if "ترکیب" in combined or "هیبرید" in combined or "hybrid" in combined:
        return "ترکیبی"
    return "حضوری"


def parse_dates(item: dict[str, Any]) -> tuple[str, int]:
    now = datetime.now(timezone.utc)
    # Use firstActivationTime if available (true original post date), else activationTime
    act = item.get("activationTime") or {}
    first_act = item.get("firstActivationTime") or {}
    date_str = first_act.get("date") or act.get("date") or ""

    if date_str:
        try:
            dt = datetime.fromisoformat(str(date_str).replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            days_ago = max(0, (now - dt).days)
            return dt.strftime("%Y-%m-%d"), days_ago
        except ValueError:
            pass

    if isinstance(act.get("passedDays"), (int, float)):
        d = max(0, int(act["passedDays"]))
        return (now - timedelta(days=d)).strftime("%Y-%m-%d"), d

    return now.strftime("%Y-%m-%d"), 0


def fetch_job_detail(job_id: str, headers: dict[str, str]) -> dict[str, Any] | None:
    try:
        resp = cffi_requests.get(
            f"{JOBPOST_DETAIL_API}?jobPostId={job_id}",
            headers=headers,
            impersonate="firefox133",
            timeout=15,
        )
        if resp.status_code == 200:
            body = resp.json()
            if body.get("isSuccess") and isinstance(body.get("data"), dict):
                return body["data"]
    except Exception:
        pass
    return None


def normalize_job_post(
    raw: dict[str, Any],
    matched_keyword: str,
    detail: dict[str, Any] | None = None,
) -> dict[str, Any]:
    job_id = str(raw.get("id") or "")
    title = str(raw.get("title") or "موقعیت هوش مصنوعی").strip()

    company_obj = raw.get("company") or {}
    company = company_obj.get("nameFa") or company_obj.get("nameEn") or "نامشخص"

    loc = raw.get("location") or {}
    city = (loc.get("city") or {}).get("titleFa") or (loc.get("province") or {}).get("titleFa") or "تهران"

    # Exact JobVision salary object: {"min": 40, "max": 80, "titleFa": "40 - 80 میلیون تومان"}
    sal_obj = raw.get("salary")
    sal_min: int | None = None
    sal_max: int | None = None
    sal_text = "توافقی"
    if isinstance(sal_obj, dict):
        if isinstance(sal_obj.get("min"), (int, float)) and sal_obj["min"] > 0:
            sal_min = int(sal_obj["min"])
        if isinstance(sal_obj.get("max"), (int, float)) and sal_obj["max"] > 0:
            sal_max = int(sal_obj["max"])
        if sal_min is not None and sal_max is None:
            sal_max = sal_min
        elif sal_max is not None and sal_min is None:
            sal_min = sal_max
        sal_text = sal_obj.get("titleFa") or (f"{sal_min} تا {sal_max} میلیون تومان" if sal_min else "توافقی")

    posted_date, days_ago = parse_dates(raw)

    # Collect skills from detail softwareSkills + jobCategories + labels + matched keyword
    skills: list[str] = [matched_keyword]
    if detail:
        for sk in detail.get("softwareSkills") or []:
            name = (sk.get("titleEn") or sk.get("titleFa") or "") if isinstance(sk, dict) else str(sk)
            if name:
                skills.append(name)
    for cat in raw.get("jobCategories") or []:
        if isinstance(cat, dict) and cat.get("titleFa"):
            skills.append(cat["titleFa"])
    for lbl in raw.get("labels") or []:
        if isinstance(lbl, str):
            skills.append(lbl)

    industry = (raw.get("industry") or {}).get("titleFa") or ""
    props = raw.get("properties") or {}
    exp_years = props.get("requiredRelatedExperienceYears")
    summary_parts = []
    if detail and detail.get("description"):
        summary_parts.append(str(detail["description"])[:260])
    else:
        if industry:
            summary_parts.append(f"صنعت: {industry}")
        if exp_years is not None:
            summary_parts.append(f"سابقه کار مرتبط: {exp_years} سال")
        wt = (raw.get("workType") or {}).get("titleFa")
        if wt:
            summary_parts.append(f"نوع همکاری: {wt}")
        benefits = [b.get("titleFa") for b in (raw.get("benefits") or []) if isinstance(b, dict) and b.get("titleFa")]
        if benefits:
            summary_parts.append("مزایا: " + "، ".join(benefits[:5]))

    return {
        "id": job_id,
        "title": title,
        "company": company,
        "board": "JobVision",
        "city": city,
        "workMode": normalize_work_mode(raw),
        "seniority": normalize_seniority(raw.get("seniorityLevel"), title),
        "salaryMinM": sal_min,
        "salaryMaxM": sal_max,
        "salaryRawText": sal_text,
        "postedDate": posted_date,
        "daysAgo": days_ago,
        "skills": list(dict.fromkeys(s for s in skills if s)),
        "industry": industry,
        "requiredExperienceYears": exp_years,
        "url": f"https://jobvision.ir/jobs/{job_id}" if job_id else "https://jobvision.ir/jobs",
        "summary": " · ".join(summary_parts) or "استخراج‌شده از جاب‌ویژن",
        "scrapedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


def fetch_page(
    keyword: str,
    page: int,
    search_id: str | None,
    auth: dict[str, str],
    use_bearer: bool,
) -> tuple[list[dict[str, Any]], str | None, int, bool]:
    """Returns (job_posts, search_id, total_count, used_bearer_ok)."""
    payload: dict[str, Any] = {
        "keyword": keyword,
        "pageSize": 30,
        "requestedPage": page,
        "sortBy": 0,  # 0 = Newest (verified from JobVision Angular bundle!)
        "searchId": search_id,
    }
    if LOOKBACK_DAYS <= 7:
        payload["searchTimeRange"] = 2  # LastWeekAgo
    elif LOOKBACK_DAYS <= 30:
        payload["searchTimeRange"] = 4  # LastMonthAgo

    headers = build_headers(auth, include_bearer=use_bearer)
    resp = cffi_requests.post(
        JOBPOST_LIST_API,
        headers=headers,
        json=payload,
        impersonate="firefox133",
        timeout=20,
    )

    # Auto-fallback to unauthenticated public request if 24h Bearer token expired
    if resp.status_code in (401, 403) and use_bearer:
        print("[WARN] توکن منقضی شده (401/403)؛ ادامه جست‌وجو در حالت عمومی بدون توکن...")
        headers = build_headers(auth, include_bearer=False)
        resp = cffi_requests.post(
            JOBPOST_LIST_API,
            headers=headers,
            json=payload,
            impersonate="firefox133",
            timeout=20,
        )
        use_bearer = False

    resp.raise_for_status()
    body = resp.json()
    data = body.get("data") or {}
    return (
        data.get("jobPosts") or [],
        data.get("searchId"),
        int(data.get("jobPostCount") or 0),
        use_bearer,
    )


def load_existing_archive() -> dict[str, dict[str, Any]]:
    if not JSON_OUT.exists():
        return {}
    try:
        items = json.loads(JSON_OUT.read_text(encoding="utf-8"))
        return {str(item["id"]): item for item in items if item.get("id")}
    except Exception:
        return {}


def main() -> None:
    parser = argparse.ArgumentParser(description="JobVision AI Job Collector")
    parser.add_argument("--with-details", action="store_true", help="دریافت شرح شغل و مهارت‌های نرم‌افزاری از GetDetail (کندتر اما کامل‌تر)")
    parser.add_argument("--no-auth", action="store_true", help="ارسال درخواست عمومی بدون Bearer token")
    args = parser.parse_args()

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    archive = load_existing_archive()
    auth = load_auth()
    use_bearer = (not args.no_auth) and bool(auth.get("authorization"))

    print(f"شروع جمع‌آوری آگهی‌های جاب‌ویژن برای {len(KEYWORDS)} کلیدواژه...")
    print(f"حالت احراز هویت: {'با Bearer Token' if use_bearer else 'عمومی (بدون توکن)'}\\n")

    for kw in KEYWORDS:
        search_id: str | None = None
        for pg in range(1, MAX_PAGES_PER_KEYWORD + 1):
            try:
                posts, search_id, total_count, use_bearer = fetch_page(
                    kw, pg, search_id, auth, use_bearer
                )
                print(f"[OK] '{kw}' | صفحه {pg} -> {len(posts)} آگهی (کل موجود: {total_count})")

                for post in posts:
                    detail = None
                    if args.with_details and post.get("id"):
                        detail = fetch_job_detail(str(post["id"]), build_headers(auth, use_bearer))
                        time.sleep(0.5)

                    norm = normalize_job_post(post, kw, detail=detail)
                    if not norm["id"]:
                        continue
                    if norm["daysAgo"] > LOOKBACK_DAYS:
                        continue
                    if ONLY_WITH_SALARY and norm["salaryMinM"] is None:
                        continue

                    if norm["id"] in archive:
                        prev_skills = archive[norm["id"]].get("skills", [])
                        merged_skills = list(dict.fromkeys(prev_skills + norm["skills"]))
                        archive[norm["id"]].update(norm)
                        archive[norm["id"]]["skills"] = merged_skills
                    else:
                        archive[norm["id"]] = norm

                if len(posts) < 30:
                    break
                time.sleep(BASE_DELAY_SECONDS + random.uniform(0.3, 1.2))
            except Exception as exc:
                print(f"[ERR] خطا برای '{kw}' صفحه {pg}: {exc}")
                break

    # Refresh daysAgo for archived records so rolling 7d/30d/90d windows stay accurate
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

    fieldnames = [
        "id", "title", "company", "board", "city", "workMode", "seniority",
        "salaryMinM", "salaryMaxM", "salaryRawText", "postedDate", "daysAgo",
        "skills", "industry", "requiredExperienceYears", "url", "summary",
    ]
    with open(CSV_OUT, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for rec in final_records:
            row = {k: rec.get(k, "") for k in fieldnames}
            row["skills"] = "; ".join(rec.get("skills", []))
            writer.writerow(row)

    print(f"\\n[DONE] مجموع {len(final_records)} موقعیت یکتا ذخیره شد:")
    print(f"  - JSON (برای بارگذاری در داشبورد وب): {JSON_OUT}")
    print(f"  - CSV  (برای اکسل و تحلیل پانداس):   {CSV_OUT}")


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

    windows_df = pd.DataFrame([
        compute_window_summary(df, 7, "۷ روز اخیر (۱ هفته)"),
        compute_window_summary(df, 30, "۳۰ روز اخیر (۱ ماه)"),
        compute_window_summary(df, 90, "۹۰ روز اخیر (۳ ماه)"),
    ])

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
            resp = cffi_requests.get(url, impersonate="firefox133", timeout=15)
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

  const requirementsTxt = `curl-cffi>=0.7.4
pandas>=2.2.0
openpyxl>=3.1.5
beautifulsoup4>=4.12.3
playwright>=1.49.0
`;

  const readmeMd = `# پروژه تحلیل بازار کار هوش مصنوعی ایران (جاب‌ویژن - نسخه اصلاح‌شده بر اساس HAR واقعی)

## نکته کلیدی درباره احراز هویت جاب‌ویژن
بررسی ترافیک واقعی \`jobvision.ir\` نشان می‌دهد که سرویس \`candidateapi.jobvision.ir\` از **کوکی** برای لاگین استفاده نمی‌کند (کوکی‌های سایت صرفاً \`cw_conversation\` برای چت و \`SERVERID\` برای لودبالانسر هستند).
احراز هویت جاب‌ویژن کاملاً مبتنی بر **OIDC Bearer JWT** (صادرشده از \`account.jobvision.ir\` با اعتبار ۲۴ ساعته در \`sessionStorage\`) و هدرهای اختصاصی Angular (\`Web-App-Version\`، \`Page-Route\`، \`ngsw-bypass\` و \`clientId\`) است.

## ۱. نصب پیش‌نیازها (Python 3.10+)

\`\`\`bash
python -m venv .venv
source .venv/bin/activate   # در ویندوز: .venv\\Scripts\\activate
pip install -r requirements.txt
\`\`\`
*(اگر فقط از روش HAR یا حالت عمومی استفاده می‌کنید، حتی نیازی به نصب مرورگر Playwright هم ندارید! در غیر این صورت: \`playwright install firefox\`)*

## ۲. احراز هویت (یکی از ۳ روش زیر را انتخاب کنید)

**روش اول (پیشنهادی و ۱۰۰٪ بدون خطای کپچا — از فایل HAR مرورگر خودتان):**
در مرورگر عادی خود وارد \`jobvision.ir/jobs\` شوید، کلید \`F12\` (تب Network) را باز کنید، روی یکی از درخواست‌ها راست‌کلیک کرده و **Save All as HAR** بزنید و اجرا کنید:
\`\`\`bash
python 01_jobvision_login.py --from-har jobvision.har
\`\`\`

**روش دوم (کپی مستقیم هدر Authorization از تب Network):**
\`\`\`bash
python 01_jobvision_login.py --token "Bearer eyJ..."
\`\`\`

**روش سوم (لاگین تعاملی با فایرفاکس Playwright):**
\`\`\`bash
playwright install firefox
python 01_jobvision_login.py
\`\`\`

## ۳. استخراج آگهی‌ها و حقوق (با ساختار واقعی API جاب‌ویژن)

\`\`\`bash
python 02_jobvision_scraper.py
\`\`\`
- اگر می‌خواهید شرح کامل شغل و مهارت‌های نرم‌افزاری را هم از \`JobPost/GetDetail\` بگیرید:
  \`python 02_jobvision_scraper.py --with-details\`
- حتی بدون لاگین (حالت عمومی) نیز قابل اجراست:
  \`python 02_jobvision_scraper.py --no-auth\`

## ۴. تحلیل ۱ هفته / ۱ ماه / ۳ ماه

\`\`\`bash
python 03_analyze_market.py
\`\`\`
و فایل \`output/jobs_dataset.json\` (یا حتی مستقیماً فایل \`.har\`) را در داشبورد وب بارگذاری کنید.
`;

  return [
    {
      filename: '01_jobvision_login.py',
      labelFa: '۱. احراز هویت (HAR / Token / Firefox)',
      language: 'python',
      descriptionFa:
        'استخراج OIDC Bearer Token و clientId از فایل HAR مرورگر (بدون خطای کپچا)، یا ثبت مستقیم توکن، یا لاگین تعاملی فایرفاکس با خواندن sessionStorage.',
      content: loginScript,
    },
    {
      filename: '02_jobvision_scraper.py',
      labelFa: '۲. استخراج API واقعی جاب‌ویژن',
      language: 'python',
      descriptionFa:
        'ارسال دقیق هدرهای Angular (Web-App-Version, clientId, Page-Route) به JobPost/List با sortBy=0 (جدیدترین) و استخراج دقیق salary.min/max و passedDays.',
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
      descriptionFa: 'مراحل گام‌به‌گام استخراج توکن از HAR یا فایرفاکس، جمع‌آوری داده و آپلود در داشبورد.',
      content: readmeMd,
    },
  ];
}
