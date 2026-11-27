import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  FileCode2,
  FileText,
  Copy,
  Check,
  Database,
  ExternalLink,
  Presentation,
} from 'lucide-react';

interface PresentationHubViewProps {
  onLoadRealDataset: () => Promise<void>;
  isLoadingDataset: boolean;
  isRealDatasetActive: boolean;
}

const PRESENTATION_HTML_URL = '/presentation/jobvision_ai_market_presentation.html';
const SCRIPT_MD_URL = '/presentation/presentation_script_fa.md';

export const PresentationHubView: React.FC<PresentationHubViewProps> = ({
  onLoadRealDataset,
  isLoadingDataset,
  isRealDatasetActive,
}) => {
  const [activeTab, setActiveTab] = useState<'deck' | 'script'>('deck');
  const [scriptText, setScriptText] = useState<string>('');
  const [scriptLoading, setScriptLoading] = useState<boolean>(true);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const iframeContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    fetch(SCRIPT_MD_URL)
      .then((res) => (res.ok ? res.text() : ''))
      .then((txt) => {
        if (mounted) {
          setScriptText(txt);
          setScriptLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setScriptLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleFullscreenPreview = () => {
    const el = iframeContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleCopyScript = async () => {
    if (!scriptText) return;
    try {
      await navigator.clipboard.writeText(scriptText);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleDownloadTxtScript = () => {
    if (!scriptText) return;
    const blob = new Blob([scriptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'presentation_script_fa.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Band */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-medium text-[#0F766E]">
              خروجی نهایی تحلیل داده‌های واقعی جاب‌ویژن · بازه ۶۰ روزه (2026-09-28 تا 2026-11-27)
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              فایل ارائه تعاملی HTML و متن کامل سخنرانی
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              تحلیل کامل ۶۳۴ آگهی خام استخراج‌شده، پاک‌سازی ۲۷۶ آگهی نویز کلیدواژه‌ای (۴۳.۵٪) و کالبدشکافی آماری ۳۵۸ فرصت شغلی واقعی در ۲۵۷ شرکت ایرانی. هر دو فایل مستقل و آماده استفاده آفلاین هستند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={PRESENTATION_HTML_URL}
              download="jobvision_ai_market_presentation.html"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              دانلود فایل ارائه (HTML کامل)
            </a>
            <a
              href={SCRIPT_MD_URL}
              download="presentation_script_fa.md"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-[#0F766E]" />
              دانلود متن سخنرانی (MD)
            </a>
            <button
              type="button"
              onClick={handleDownloadTxtScript}
              disabled={!scriptText}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              متن سخنرانی (TXT)
            </button>
          </div>
        </div>

        {/* 4 Headline KPI Numbers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-200">
          <div>
            <div className="text-xs text-slate-500">آگهی خام / پاک‌سازی‌شده</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              ۶۳۴ ← ۳۵۸ آگهی
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              ۲۲۶ تخصصی AI · ۱۳۲ مجهز به AI · ۲۷۶ نویز
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">شتاب زمانی (۷ / ۳۰ روز اخیر)</div>
            <div className="mt-1 text-xl font-bold text-[#0F766E] tabular-nums">
              ۱۰۳ / ۲۶۵ آگهی
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              ۲۸.۸٪ در هفته اخیر · ۷۴.۰٪ در ماه اخیر
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">میانه / میانگین / سقف حقوق</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              ۵۵ / ۶۷.۲ / ۳۰۰ م
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              تهران ۷۰ م · ارشد ۷۵ م · شفافیت ۲۷.۴٪
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">نسبت RAG به Fine-tuning</div>
            <div className="mt-1 text-xl font-bold text-amber-700 tabular-nums">
              ۱۴۱ در برابر ۳۵ (۴×)
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              ۵۱ آگهی هم‌زمان LLM + RAG + Agentic
            </div>
          </div>
        </div>

        {/* Action Strip to Load Real Dataset into Analytics Dashboard */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-slate-600 flex items-center gap-2">
            <Database className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {isRealDatasetActive
                ? 'فایل واقعی jobs_dataset.json هم‌اکنون در تب «تحلیل بازار و حقوق» بارگذاری شده است.'
                : 'می‌خواهید همین ۶۳۴ آگهی واقعی جاب‌ویژن را مستقیماً در نمودارهای داشبورد اصلی هم ببینید؟'}
            </span>
          </div>
          <button
            type="button"
            onClick={onLoadRealDataset}
            disabled={isLoadingDataset}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0F766E] bg-[#0F766E]/10 rounded-md hover:bg-[#0F766E]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5" />
            {isLoadingDataset
              ? 'در حال بارگذاری داده...'
              : isRealDatasetActive
                ? 'مشاهده در داشبورد تحلیل بازار'
                : 'بارگذاری jobs_dataset.json در داشبورد'}
          </button>
        </div>
      </section>

      {/* Interactive Workspace Switcher: Live Deck Preview vs Full Script Viewer */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => setActiveTab('deck')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'deck'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              پیش‌نمایش زنده ارائه HTML (۱۲ اسلاید)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('script')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'script'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              متن کامل سخنرانی و تحلیل (اسلاید به اسلاید)
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'deck' ? (
              <>
                <button
                  type="button"
                  onClick={handleFullscreenPreview}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  نمایش تمام‌صفحه
                </button>
                <a
                  href={PRESENTATION_HTML_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  باز کردن مستقل
                </a>
              </>
            ) : (
              <button
                type="button"
                onClick={handleCopyScript}
                disabled={!scriptText}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    کپی شد
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    کپی کل متن سخنرانی
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {activeTab === 'deck' ? (
          <div ref={iframeContainerRef} className="bg-[#0A101D] w-full">
            <iframe
              src={PRESENTATION_HTML_URL}
              title="ارائه تحلیل جامع بازار کار هوش مصنوعی ایران"
              className="w-full h-[640px] lg:h-[700px] border-0 block"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="p-6 max-h-[700px] overflow-y-auto bg-white">
            {scriptLoading ? (
              <div className="py-12 text-center text-sm text-slate-500">
                در حال بارگذاری متن کامل سخنرانی...
              </div>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-sm leading-8 text-slate-800 max-w-4xl mx-auto">
                {scriptText}
              </pre>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
