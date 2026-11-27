import React, { useMemo, useState } from 'react';
import { ExternalLink, FileText, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { JobRecord, PdfTopicId } from '../types/jobs';
import { ATTACHED_PDF_PATH, PDF_TOPIC_CLUSTERS } from '../data/pdfTopics';
import { computeTopicDemandStats, formatFaNumber } from '../utils/analytics';

interface PdfMapperViewProps {
  jobs: JobRecord[];
  selectedTopics: PdfTopicId[];
  onToggleTopic: (id: PdfTopicId) => void;
  onSelectAllTopics: () => void;
  onGoToScripts: () => void;
}

export const PdfMapperView: React.FC<PdfMapperViewProps> = ({
  jobs,
  selectedTopics,
  onToggleTopic,
  onSelectAllTopics,
  onGoToScripts,
}) => {
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const statsMap = useMemo(() => {
    const stats = computeTopicDemandStats(jobs);
    return stats.reduce(
      (acc, s) => {
        acc[s.id] = s;
        return acc;
      },
      {} as Record<PdfTopicId, (typeof stats)[number]>
    );
  }, [jobs]);

  return (
    <div className="space-y-8">
      {/* Header anchored to the friend's attached PDF */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs text-slate-500">
            منبع استخراج کلیدواژه‌ها · فایل ارائه دانشگاهی پیوست‌شده (۱۶ اسلاید)
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            تبدیل سرفصل‌های ارائه «LLM، RAG و Fine-tuning» به کلیدواژه‌های واقعی بازار کار ایران
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            هر سرفصل زیر مستقیماً از اسلایدهای فایل PDF دوست شما استخراج و به عبارات فارسی و انگلیسی
            کارفرمایان ایرانی در جاب‌ویژن نگاشت شده است. فعال یا غیرفعال کردن هر بخش، هم فیلتر داشبورد تحلیل
            و هم لیست کلیدواژه‌های اسکریپت پایتون را به‌طور خودکار تنظیم می‌کند.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPdfPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showPdfPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPdfPreview ? 'بستن پیش‌نمایش PDF' : 'پیش‌نمایش فایل ارائه'}
          </button>
          <a
            href={ATTACHED_PDF_PATH}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            باز کردن PDF
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <button
            type="button"
            onClick={onGoToScripts}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            تولید اسکریپت با این سرفصل‌ها
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Optional Embedded PDF Viewer */}
      {showPdfPreview && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>فایل ارائه پیوست‌شده: LLM، RAG و Fine-tuning</span>
            <a
              href={ATTACHED_PDF_PATH}
              download="LLM_RAG_Fine-tuning.pdf"
              className="text-[#0F766E] hover:underline"
            >
              دانلود PDF اصلی
            </a>
          </div>
          <iframe
            src={ATTACHED_PDF_PATH}
            title="پیش‌نمایش فایل ارائه LLM، RAG و Fine-tuning"
            className="w-full h-[520px] bg-slate-100"
          />
        </section>
      )}

      {/* Selection Bar */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <div>
          سرفصل‌های فعال در تحلیل و خزنده پایتون:{' '}
          <span className="font-semibold text-slate-900 tabular-nums">
            {formatFaNumber(selectedTopics.length)} از {formatFaNumber(PDF_TOPIC_CLUSTERS.length)}
          </span>
        </div>
        {selectedTopics.length < PDF_TOPIC_CLUSTERS.length && (
          <button
            type="button"
            onClick={onSelectAllTopics}
            className="text-[#0F766E] font-medium hover:underline cursor-pointer"
          >
            انتخاب همه سرفصل‌ها
          </button>
        )}
      </div>

      {/* Topic Mapping List (Flat single-elevation hairline list) */}
      <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {PDF_TOPIC_CLUSTERS.map((cluster, idx) => {
          const isSelected = selectedTopics.includes(cluster.id);
          const stat = statsMap[cluster.id];
          return (
            <div
              key={cluster.id}
              className={`p-6 transition-colors ${isSelected ? 'bg-white' : 'bg-slate-50/50 opacity-75'}`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 max-w-3xl">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleTopic(cluster.id)}
                        className="w-4 h-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                      />
                      <span className="text-base font-semibold text-slate-900">
                        {formatFaNumber(idx + 1)}. {cluster.titleFa}
                      </span>
                    </label>
                  </div>
                  <div className="text-xs text-slate-500">
                    <span className="font-latin">{cluster.titleEn}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span>{cluster.slideNumbers}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{cluster.summaryFa}</p>
                </div>

                {/* Right-side live market readout for this slide topic */}
                <div className="flex sm:flex-row lg:flex-col items-start lg:items-end gap-4 lg:gap-1 shrink-0 text-left">
                  <div className="text-xs text-slate-500">
                    آگهی منطبق (۹۰ روز):{' '}
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatFaNumber(stat?.count ?? 0)} مورد
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    میانه حقوق:{' '}
                    <span className="font-semibold text-[#0F766E] tabular-nums">
                      {stat?.medianSalaryM ? `${formatFaNumber(stat.medianSalaryM)} میلیون تومان` : 'توافقی'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Structured Keyword & Role Mapping */}
              <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="font-medium text-slate-800 mb-1">عناوین رایج در جاب‌ویژن</div>
                  <div className="text-slate-600 leading-relaxed">
                    {cluster.iranianJobTitles.join(' · ')}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-slate-800 mb-1">کلیدواژه‌های جست‌وجو (انگلیسی و فارسی)</div>
                  <div className="text-slate-600 leading-relaxed">
                    <span className="font-mono-code text-slate-700" dir="ltr">
                      {cluster.searchKeywordsEn.join(', ')}
                    </span>
                    <span className="mx-1.5 text-slate-300">/</span>
                    <span>{cluster.searchKeywordsFa.join('، ')}</span>
                  </div>
                </div>
                <div>
                  <div className="font-medium text-slate-800 mb-1">ابزارها و استک پرتقاضا</div>
                  <div className="text-slate-600 font-latin leading-relaxed">
                    {cluster.coreTools.join(' · ')}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
