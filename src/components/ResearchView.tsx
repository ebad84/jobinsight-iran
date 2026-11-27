import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  IRANIAN_JOB_BOARDS,
  JOBVISION_ENDPOINTS,
  JOBVISION_FINDINGS,
  OPEN_SOURCE_ECOSYSTEM,
} from '../data/researchData';

const DEVTOOLS_SAMPLE_PAYLOAD = `{
  "keyword": "LLM",
  "pageSize": 30,
  "requestedPage": 1,
  "sortBy": 0,
  "searchId": null
}`;

const MCP_CONFIG_SNIPPET = `{
  "mcpServers": {
    "iran-jobs": {
      "command": "uvx",
      "args": ["iran-jobs-mcp"]
    }
  }
}`;

export const ResearchView: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-8">
      {/* Header summary */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          گزارش تحقیق فنی جاب‌ویژن و اکوسیستم سایت‌های کاریابی ایران
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
          جمع‌بندی بررسی معماری وب‌اپلیکیشن جاب‌ویژن (JobVision)، ساختار APIهای داخلی، سازوکار لاگین
          و محدودیت‌های امنیتی، ابزارهای متن‌باز آماده (مانند iran-jobs-mcp) و مقایسه سایر سایت‌های
          کاریابی ایران برای موقعیت‌های تخصصی هوش مصنوعی.
        </p>
      </section>

      {/* Section 1: JobVision Internal Endpoints */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            ۰۱. نقشه اندپوینت‌ها و مسیرهای داده جاب‌ویژن (JobVision)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            جاب‌ویژن API عمومی مستندشده ندارد، اما کلاینت SPA آن با سرویس candidateapi.jobvision.ir در قالب JSON ارتباط می‌گیرد.
          </p>
        </div>
        <div className="divide-y divide-slate-200">
          {JOBVISION_ENDPOINTS.map((ep) => (
            <div key={ep.path} className="p-6 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3 overflow-x-auto" dir="ltr">
                  <span className="text-xs font-mono-code font-semibold text-[#0F766E] shrink-0">
                    {ep.method}
                  </span>
                  <code className="text-xs font-mono-code text-slate-900">{ep.path}</code>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(ep.path, ep.path)}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
                >
                  {copiedId === ep.path ? (
                    <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  کپی مسیر
                </button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{ep.purposeFa}</p>
              <div className="text-xs text-slate-500">
                <span className="font-medium text-slate-700">احراز هویت: </span>
                {ep.authRequired}
              </div>
              <div className="text-xs text-slate-500">
                <span className="font-medium text-slate-700">فیلدهای کلیدی خروجی: </span>
                <span className="font-mono-code text-slate-700" dir="ltr">
                  {ep.keyFields.join(' · ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Architecture & Auth Insights + Sample Payload */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              ۰۲. یافته‌های کلیدی در مورد لاگین، حقوق و آرشیو ۳ ماهه
            </h3>
          </div>
          {JOBVISION_FINDINGS.map((item) => (
            <div key={item.titleFa} className="p-6 space-y-1.5">
              <h4 className="text-sm font-semibold text-slate-900">{item.titleFa}</h4>
              <p className="text-sm text-slate-600 leading-relaxed">{item.bodyFa}</p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Payload Reference */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">
                نمونه بدنه درخواست JobPost/List
              </div>
              <button
                type="button"
                onClick={() => copyText('payload', DEVTOOLS_SAMPLE_PAYLOAD)}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {copiedId === 'payload' ? (
                  <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                کپی
              </button>
            </div>
            <pre className="p-4 bg-[#0F172A] text-slate-100 text-xs font-mono-code overflow-x-auto" dir="ltr">
              <code>{DEVTOOLS_SAMPLE_PAYLOAD}</code>
            </pre>
            <div className="px-5 py-3 text-xs text-slate-600 leading-relaxed">
              نکته سریع: اگر می‌خواهید بدون اجرای پایتون هم داده زنده را تحلیل کنید، در مرورگر خود روی صفحه jobvision.ir/jobs از تب Network خروجی HAR بگیرید (یا پاسخ JobPost/List را کپی کنید) و مستقیماً در پنجره «بارگذاری فایل JSON/CSV/HAR» همین برنامه آپلود کنید.
            </div>
          </div>

          {/* MCP Ready Config */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">
                راه‌اندازی سریع iran-jobs-mcp (ابزار آماده جامعه متن‌باز)
              </div>
              <button
                type="button"
                onClick={() => copyText('mcp', MCP_CONFIG_SNIPPET)}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {copiedId === 'mcp' ? (
                  <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                کپی
              </button>
            </div>
            <pre className="p-4 bg-[#0F172A] text-slate-100 text-xs font-mono-code overflow-x-auto" dir="ltr">
              <code>{MCP_CONFIG_SNIPPET}</code>
            </pre>
            <div className="px-5 py-3 text-xs text-slate-600 leading-relaxed">
              پکیج متن‌باز <span className="font-mono-code text-slate-800">sepehr071/iran-jobs-mcp</span> ابزارهای آماده{' '}
              <span className="font-mono-code text-slate-800">jv_search</span>،{' '}
              <span className="font-mono-code text-slate-800">jv_pay_stats</span> و{' '}
              <span className="font-mono-code text-slate-800">jv_company</span> را برای جاب‌ویژن، جابینجا و ایران‌تلنت فراهم می‌کند.
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Open-Source Tools & Data Sources */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            ۰۳. ابزارها و منابع آماده برای تحلیل بازار کار هوش مصنوعی ایران
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-200">
          {OPEN_SOURCE_ECOSYSTEM.map((tool, index) => (
            <div
              key={tool.name}
              className={`p-6 space-y-2.5 ${index >= 2 ? 'border-t border-slate-200' : ''}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900 font-latin">{tool.name}</h4>
                <span className="text-xs text-slate-500 font-mono-code" dir="ltr">
                  {tool.repoOrPackage}
                </span>
              </div>
              <div className="text-xs text-slate-500">{tool.language}</div>
              <p className="text-sm text-slate-700 leading-relaxed">{tool.summaryFa}</p>
              <ul className="space-y-1 pt-1 text-xs text-slate-600 list-disc pr-4">
                {tool.capabilities.map((cap) => (
                  <li key={cap}>{cap}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Iranian Job Boards Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            ۰۴. مقایسه سایت‌های کاریابی ایران برای موقعیت‌های LLM، RAG و Fine-tuning
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-3 px-5">پلتفرم</th>
                <th className="py-3 px-4">حجم آگهی AI</th>
                <th className="py-3 px-4">شفافیت حقوق</th>
                <th className="py-3 px-4">معماری فنی</th>
                <th className="py-3 px-4">محدودیت ضدبات</th>
                <th className="py-3 px-5">بهترین کاربرد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {IRANIAN_JOB_BOARDS.map((b) => (
                <tr key={b.domain} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="font-medium text-slate-900">{b.name}</div>
                    <div className="text-xs text-slate-500 font-mono-code" dir="ltr">
                      {b.domain}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{b.aiJobVolume}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{b.salaryTransparency}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 font-latin">{b.techStructure}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{b.antiBotLevel}</td>
                  <td className="py-3.5 px-5 text-xs text-slate-700 leading-relaxed">{b.bestUseFa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
