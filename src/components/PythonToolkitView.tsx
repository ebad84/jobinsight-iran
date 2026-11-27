import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FolderArchive, Plus, X } from 'lucide-react';
import { PdfTopicId, ScraperConfig } from '../types/jobs';
import { PDF_TOPIC_CLUSTERS } from '../data/pdfTopics';
import { buildSearchKeywords, generatePythonProject } from '../utils/pythonGenerator';
import { formatFaNumber } from '../utils/analytics';

interface PythonToolkitViewProps {
  config: ScraperConfig;
  onChangeConfig: (next: ScraperConfig) => void;
  onOpenImport: () => void;
}

export const PythonToolkitView: React.FC<PythonToolkitViewProps> = ({
  config,
  onChangeConfig,
  onOpenImport,
}) => {
  const files = useMemo(() => generatePythonProject(config), [config]);
  const keywords = useMemo(() => buildSearchKeywords(config), [config]);
  const [activeFileName, setActiveFileName] = useState<string>(files[0].filename);
  const [copied, setCopied] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [downloadingZip, setDownloadingZip] = useState(false);

  const activeFile = files.find((f) => f.filename === activeFileName) ?? files[0];

  const toggleTopic = (id: PdfTopicId) => {
    const exists = config.selectedTopics.includes(id);
    const nextTopics = exists
      ? config.selectedTopics.filter((t) => t !== id)
      : [...config.selectedTopics, id];
    if (nextTopics.length === 0) return;
    onChangeConfig({ ...config, selectedTopics: nextTopics });
  };

  const addCustomKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customInput.trim();
    if (!val || config.customKeywords.includes(val)) return;
    onChangeConfig({ ...config, customKeywords: [...config.customKeywords, val] });
    setCustomInput('');
  };

  const removeCustomKeyword = (kw: string) => {
    onChangeConfig({
      ...config,
      customKeywords: config.customKeywords.filter((k) => k !== kw),
    });
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('jobvision-ai-analyzer');
      if (root) {
        files.forEach((f) => root.file(f.filename, f.content));
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'jobvision-ai-analyzer.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Intro + One-click Bundle Download */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <h2 className="text-lg font-semibold text-slate-900">
            بسته اسکریپت‌های پایتون لاگین و استخراج داده از جاب‌ویژن
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            هر تغییری در کلیدواژه‌ها، بازه زمانی یا تنظیمات اعمال کنید، کدهای پایتون زیر به‌صورت زنده
            به‌روزرسانی می‌شوند. اسکریپت احراز هویت مطابق معماری واقعی OIDC جاب‌ویژن (Bearer JWT داخل
            sessionStorage بدون کوکی) بازنویسی شده و از ۳ روش استخراج از HAR، وارد کردن مستقیم توکن و
            ورود با Firefox پشتیبانی می‌کند.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            آپلود خروجی در داشبورد
          </button>
          <button
            type="button"
            disabled={downloadingZip}
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <FolderArchive className="w-4 h-4" />
            {downloadingZip ? 'در حال ساخت فایل ZIP...' : 'دانلود کل پروژه پایتون (ZIP)'}
          </button>
        </div>
      </section>

      {/* Live Scraper Configurator */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">تنظیمات اسکریپت جمع‌آوری داده</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              مجموع کلیدواژه‌های فعال در اسکریپت: {formatFaNumber(keywords.length)} عبارت جست‌وجو
            </p>
          </div>
        </div>

        {/* Topic toggles synced with PDF */}
        <div className="space-y-2.5">
          <div className="text-xs font-medium text-slate-600">
            سرفصل‌های فایل ارائه برای جست‌وجو در جاب‌ویژن:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {PDF_TOPIC_CLUSTERS.map((topic) => {
              const checked = config.selectedTopics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => toggleTopic(topic.id)}
                  className={`text-right px-3.5 py-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#0F766E] bg-[#0F766E]/[0.05] text-slate-900 font-medium'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{topic.titleFa}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">{topic.slideNumbers}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">بازه زمانی هدف (LOOKBACK_DAYS)</label>
            <select
              value={config.lookbackDays}
              onChange={(e) =>
                onChangeConfig({ ...config, lookbackDays: Number(e.target.value) as 7 | 30 | 90 })
              }
              className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
            >
              <option value={7}>۷ روز اخیر (۱ هفته)</option>
              <option value={30}>۳۰ روز اخیر (۱ ماه)</option>
              <option value={90}>۹۰ روز اخیر (۳ ماه + ادغام آرشیو)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">روش اتصال به جاب‌ویژن</label>
            <select
              value={config.fetchStrategy}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  fetchStrategy: e.target.value as ScraperConfig['fetchStrategy'],
                })
              }
              className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
            >
              <option value="curl_cffi_api">سریع: API مستقیم (curl_cffi + پشتیبان Playwright)</option>
              <option value="playwright_intercept">پایدار: شنود شبکه مرورگر (Playwright XHR)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              حداکثر صفحه برای هر کلیدواژه ({formatFaNumber(config.maxPagesPerKeyword)} صفحه)
            </label>
            <input
              type="range"
              min={1}
              max={8}
              value={config.maxPagesPerKeyword}
              onChange={(e) =>
                onChangeConfig({ ...config, maxPagesPerKeyword: Number(e.target.value) })
              }
              className="w-full accent-[#0F766E] mt-2"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              تاخیر بین درخواست‌ها ({formatFaNumber(config.delaySeconds)} ثانیه)
            </label>
            <input
              type="range"
              min={1}
              max={6}
              step={0.5}
              value={config.delaySeconds}
              onChange={(e) =>
                onChangeConfig({ ...config, delaySeconds: Number(e.target.value) })
              }
              className="w-full accent-[#0F766E] mt-2"
            />
          </div>
        </div>

        {/* Custom keyword addition + salary filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <form onSubmit={addCustomKeyword} className="flex items-center gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="افزودن کلیدواژه دلخواه (مثلاً DeepSeek یا CrewAI)..."
              className="h-9 px-3 w-72 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F766E]/25"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              افزودن
            </button>
          </form>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.onlyWithSalary}
              onChange={(e) => onChangeConfig({ ...config, onlyWithSalary: e.target.checked })}
              className="rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
            />
            فقط ذخیره آگهی‌های دارای عدد حقوق (حذف آگهی‌های توافقی)
          </label>
        </div>

        {config.customKeywords.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
            <span className="text-slate-500">کلیدواژه‌های اضافه شده:</span>
            {config.customKeywords.map((kw) => (
              <span key={kw} className="inline-flex items-center gap-1 font-latin text-slate-800">
                {kw}
                <button
                  type="button"
                  onClick={() => removeCustomKeyword(kw)}
                  aria-label={`حذف ${kw}`}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Script Viewer */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* File Tabs */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 pt-3 flex items-center gap-1 overflow-x-auto">
          {files.map((f) => {
            const active = f.filename === activeFile.filename;
            return (
              <button
                key={f.filename}
                type="button"
                onClick={() => setActiveFileName(f.filename)}
                className={`px-3.5 py-2 text-xs font-medium rounded-t-md border-t border-x transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F766E] border-slate-200 -mb-px'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {f.labelFa}
              </button>
            );
          })}
        </div>

        {/* File Meta & Actions */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 font-mono-code" dir="ltr">
              {activeFile.filename}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{activeFile.descriptionFa}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'کپی شد' : 'کپی کد'}
            </button>
            <button
              type="button"
              onClick={handleDownloadSingle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              دانلود این فایل
            </button>
          </div>
        </div>

        {/* Code Viewport (Strict LTR) */}
        <div className="bg-[#0F172A] text-slate-100 overflow-x-auto max-h-[560px]" dir="ltr">
          <pre className="p-5 text-xs leading-6 font-mono-code">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </section>

      {/* Quick 4-Step Execution Guide */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-4">
          مسیر اجرای گام‌به‌گام روی سیستم شخصی شما
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0F766E]">۰۱. نصب محیط پایتون</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              پروژه ZIP را باز کرده و با دستور{' '}
              <span className="font-mono-code text-slate-800">pip install -r requirements.txt</span>{' '}
              پیش‌نیازها را نصب کنید. (برای روش HAR یا اجرای عمومی نیازی به نصب Playwright نیست.)
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0F766E]">۰۲. استخراج توکن (HAR / Token / Firefox)</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              سریع‌ترین روش: با دستور{' '}
              <span className="font-mono-code text-slate-800">python 01_jobvision_login.py --from-har file.har</span>{' '}
              توکن Bearer و clientId را از فایل HAR مرورگر استخراج و تأیید کنید (بدون درگیری با Arcaptcha).
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0F766E]">۰۳. استخراج و ادغام آرشیو</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              فایل <span className="font-mono-code text-slate-800">02_jobvision_scraper.py</span> را اجرا کنید (حتی بدون لاگین با{' '}
              <span className="font-mono-code text-slate-800">--no-auth</span> هم کار می‌کند). نتایج در{' '}
              <span className="font-mono-code text-slate-800">output/jobs_dataset.json</span> ذخیره و با دفعات قبلی ادغام می‌شوند.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0F766E]">۰۴. تحلیل بصری و اکسل</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              با <span className="font-mono-code text-slate-800">03_analyze_market.py</span> گزارش اکسل بسازید یا فایل{' '}
              <span className="font-mono-code text-slate-800">jobs_dataset.json</span> و حتی فایل{' '}
              <span className="font-mono-code text-slate-800">.har</span> را مستقیماً در همین داشبورد آپلود کنید.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
