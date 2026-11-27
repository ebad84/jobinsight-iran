import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ComposedChart,
  Line,
} from 'recharts';
import {
  Download,
  Upload,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import {
  DataSourceMode,
  JobRecord,
  PdfTopicId,
  SeniorityLevel,
  TimeWindow,
  WorkMode,
} from '../types/jobs';
import { TOPIC_MAP } from '../data/pdfTopics';
import {
  computeSeniorityStats,
  computeTopicDemandStats,
  computeTrendSeries,
  computeWindowMetrics,
  formatFaNumber,
  jobMidSalary,
  jobsToCsv,
  windowToDays,
} from '../utils/analytics';

interface AnalyticsViewProps {
  jobs: JobRecord[];
  dataSourceMode: DataSourceMode;
  importedFileName: string | null;
  selectedTopics: PdfTopicId[];
  onOpenImport: () => void;
  onResetToBenchmark: () => void;
  onGoToScripts: () => void;
}

const SENIORITY_OPTIONS: Array<{ value: SeniorityLevel | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'همه سطوح' },
  { value: 'Junior', label: 'کارشناس (Junior)' },
  { value: 'Mid', label: 'میان‌رده (Mid)' },
  { value: 'Senior', label: 'ارشد (Senior)' },
  { value: 'Lead', label: 'سرپرست (Lead)' },
];

const WORKMODE_OPTIONS: Array<{ value: WorkMode | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'همه حالت‌ها' },
  { value: 'حضوری', label: 'حضوری' },
  { value: 'ترکیبی', label: 'ترکیبی' },
  { value: 'دورکاری', label: 'دورکاری' },
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  jobs,
  dataSourceMode,
  importedFileName,
  selectedTopics,
  onOpenImport,
  onResetToBenchmark,
  onGoToScripts,
}) => {
  const [activeWindow, setActiveWindow] = useState<TimeWindow>('30d');
  const [seniorityFilter, setSeniorityFilter] = useState<SeniorityLevel | 'ALL'>('ALL');
  const [workModeFilter, setWorkModeFilter] = useState<WorkMode | 'ALL'>('ALL');
  const [onlyWithSalary, setOnlyWithSalary] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'daysAgo' | 'salary'>('daysAgo');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  // Filter by selected PDF topics first
  const topicScopedJobs = useMemo(() => {
    if (selectedTopics.length === 0) return jobs;
    return jobs.filter((j) => j.matchedTopics.some((t) => selectedTopics.includes(t)));
  }, [jobs, selectedTopics]);

  // 3-window comparative metrics (always calculated on topic-scoped jobs)
  const w7 = useMemo(() => computeWindowMetrics(topicScopedJobs, '7d'), [topicScopedJobs]);
  const w30 = useMemo(() => computeWindowMetrics(topicScopedJobs, '30d'), [topicScopedJobs]);
  const w90 = useMemo(() => computeWindowMetrics(topicScopedJobs, '90d'), [topicScopedJobs]);

  const activeMetrics = activeWindow === '7d' ? w7 : activeWindow === '30d' ? w30 : w90;

  // Filtered jobs for charts & table in the selected window
  const filteredJobs = useMemo(() => {
    const maxDays = windowToDays(activeWindow);
    const q = searchQuery.trim().toLowerCase();

    const list = topicScopedJobs.filter((j) => {
      if (j.daysAgo > maxDays) return false;
      if (seniorityFilter !== 'ALL' && j.seniority !== seniorityFilter) return false;
      if (workModeFilter !== 'ALL' && j.workMode !== workModeFilter) return false;
      if (onlyWithSalary && j.salaryMinM === null && j.salaryMaxM === null) return false;
      if (q) {
        const haystack = `${j.title} ${j.company} ${j.city} ${j.skills.join(' ')} ${j.summary}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortField === 'salary') {
        const sa = jobMidSalary(a) ?? -1;
        const sb = jobMidSalary(b) ?? -1;
        return sb - sa;
      }
      return a.daysAgo - b.daysAgo;
    });
  }, [topicScopedJobs, activeWindow, seniorityFilter, workModeFilter, onlyWithSalary, searchQuery, sortField]);

  const trendData = useMemo(
    () => computeTrendSeries(filteredJobs, activeWindow),
    [filteredJobs, activeWindow]
  );

  const seniorityStats = useMemo(() => computeSeniorityStats(filteredJobs), [filteredJobs]);
  const topicStats = useMemo(() => computeTopicDemandStats(filteredJobs), [filteredJobs]);

  const handleExportCsv = () => {
    const csv = jobsToCsv(filteredJobs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobvision_ai_analysis_${activeWindow}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Data Source Context Notice */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-500">
            {dataSourceMode === 'benchmark'
              ? 'منبع داده فعلی · مجموعه مرجع کالیبره‌شده با گزارش حقوق ۱۴۰۳–۱۴۰۵ جاب‌ویژن'
              : `منبع داده فعلی · فایل بارگذاری‌شده شما (${importedFileName ?? 'jobs_dataset.json'})`}
          </div>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            {dataSourceMode === 'benchmark'
              ? 'به‌دلیل محدودیت CORS مرورگر روی سرورهای جاب‌ویژن، ابتدا داده‌های مرجع بازار کار هوش مصنوعی (تطبیق‌یافته با بازه‌های حقوق جاب‌ویژن و مباحث فایل ارائه) نمایش داده شده است. پس از اجرای اسکریپت پایتون، فایل jobs_dataset.json خروجی را اینجا بارگذاری کنید تا کل داشبورد با آگهی‌های زنده شما محاسبه شود.'
              : `تحلیل زنده روی ${formatFaNumber(jobs.length)} موقعیت شغلی استخراج‌شده شما فعال است. تمام نمودارها، میانه حقوق و بازه‌های ۱ هفته، ۱ ماه و ۳ ماه از داده‌های واقعی شما محاسبه می‌شوند.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {dataSourceMode === 'imported' ? (
            <button
              type="button"
              onClick={onResetToBenchmark}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              بازگشت به داده مرجع
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToScripts}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              دریافت اسکریپت پایتون
            </button>
          )}
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            بارگذاری داده واقعی جاب‌ویژن
          </button>
        </div>
      </section>

      {/* Primary Workspace Toolbar: Time Window Segmented Control & Filters */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg w-fit">
          {(
            [
              { id: '7d', label: '۷ روز اخیر (۱ هفته)' },
              { id: '30d', label: '۳۰ روز اخیر (۱ ماه)' },
              { id: '90d', label: '۹۰ روز اخیر (۳ ماه)' },
            ] as const
          ).map((tab) => {
            const active = activeWindow === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveWindow(tab.id)}
                className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="فیلتر سطح ارشدیت"
            value={seniorityFilter}
            onChange={(e) => setSeniorityFilter(e.target.value as SeniorityLevel | 'ALL')}
            className="h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
          >
            {SENIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="فیلتر نوع حضور"
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value as WorkMode | 'ALL')}
            className="h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
          >
            {WORKMODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyWithSalary}
              onChange={(e) => setOnlyWithSalary(e.target.checked)}
              className="rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
            />
            فقط دارای حقوق اعلامی
          </label>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            خروجی CSV
          </button>
        </div>
      </section>

      {/* 4-Column Flat KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">تعداد آگهی‌های مرتبط ({activeMetrics.labelFa})</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 tabular-nums">
              {formatFaNumber(filteredJobs.length)}
            </span>
            <span className="text-xs text-slate-500">موقعیت شغلی</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            میانگین ثبت: {formatFaNumber(activeMetrics.dailyVelocity)} آگهی در روز
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">میانه حقوق ماهانه (اعلامی)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-[#0F766E] tabular-nums">
              {activeMetrics.medianSalaryM !== null ? formatFaNumber(activeMetrics.medianSalaryM) : '—'}
            </span>
            <span className="text-xs text-slate-500">میلیون تومان</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            بازه میانی (P25 تا P75):{' '}
            {activeMetrics.p25SalaryM && activeMetrics.p75SalaryM
              ? `${formatFaNumber(activeMetrics.p25SalaryM)} تا ${formatFaNumber(activeMetrics.p75SalaryM)} م.ت`
              : 'داده ناکافی'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">نرخ شفافیت حقوق در آگهی‌ها</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 tabular-nums">
              {formatFaNumber(activeMetrics.salaryDisclosureRate)}٪
            </span>
            <span className="text-xs text-slate-500">دارای عدد حقوق</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {formatFaNumber(activeMetrics.withSalaryCount)} آگهی با حقوق مشخص ·{' '}
            {formatFaNumber(activeMetrics.totalJobs - activeMetrics.withSalaryCount)} توافقی
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">سهم دورکاری و ترکیبی (Hybrid)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900 tabular-nums">
              {formatFaNumber(activeMetrics.remoteOrHybridRate)}٪
            </span>
            <span className="text-xs text-slate-500">انعطاف‌پذیر</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            پرتقاضاترین مهارت:{' '}
            {activeMetrics.topTopicId ? TOPIC_MAP[activeMetrics.topTopicId].titleFa.split('(')[0] : '—'}
          </div>
        </div>
      </section>

      {/* Side-by-Side Horizon Comparison Matrix: 1 Week vs 1 Month vs 3 Months */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              مقایسه تطبیقی بازه‌های ۱ هفته، ۱ ماه و ۳ ماه اخیر
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              رصد سرعت انتشار آگهی، روند تغییر حقوق میانه و مهارت‌های پردرآمد در سه افق زمانی
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-3 px-5">بازه زمانی</th>
                <th className="py-3 px-4">کل آگهی‌ها</th>
                <th className="py-3 px-4">نرخ روزانه</th>
                <th className="py-3 px-4">شفافیت حقوق</th>
                <th className="py-3 px-4">چارک ۲۵٪ (م.ت)</th>
                <th className="py-3 px-4">میانه حقوق (م.ت)</th>
                <th className="py-3 px-4">چارک ۷۵٪ (م.ت)</th>
                <th className="py-3 px-4">دورکاری / ترکیبی</th>
                <th className="py-3 px-5">پردرآمدترین شاخه ارائه</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {[w7, w30, w90].map((row) => {
                const isSelected = row.window === activeWindow;
                return (
                  <tr
                    key={row.window}
                    onClick={() => setActiveWindow(row.window)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#0F766E]/[0.04]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                      {row.labelFa}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-medium text-slate-800">
                      {formatFaNumber(row.totalJobs)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-600">
                      {formatFaNumber(row.dailyVelocity)} / روز
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-600">
                      {formatFaNumber(row.salaryDisclosureRate)}٪
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-600">
                      {formatFaNumber(row.p25SalaryM)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-[#0F766E]">
                      {formatFaNumber(row.medianSalaryM)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-600">
                      {formatFaNumber(row.p75SalaryM)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-600">
                      {formatFaNumber(row.remoteOrHybridRate)}٪
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-700 whitespace-nowrap">
                      {row.highestPayingTopicId
                        ? TOPIC_MAP[row.highestPayingTopicId].titleEn.split('&')[0].trim()
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2-Column Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Chart 1: Posting Volume & Salary Trend */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              روند حجم آگهی و میانه حقوق در {activeMetrics.labelFa}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ستون‌ها تعداد موقعیت‌های منتشرشده و خط نارنجی میانه حقوق (میلیون تومان) را نشان می‌دهد
            </p>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#D97706' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="count"
                  name="تعداد آگهی"
                  fill="#0F766E"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="medianSalaryM"
                  name="میانه حقوق (م.ت)"
                  stroke="#D97706"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#D97706' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Salary Range by Seniority */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              مقایسه حقوق بر اساس سطح ارشدیت (میلیون تومان)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              کف حقوق اعلامی، میانه بازار و سقف حقوق در رده‌های Junior تا Lead
            </p>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={seniorityStats} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="seniority" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Bar dataKey="minM" name="حداقل حقوق (م.ت)" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="medianM" name="میانه حقوق (م.ت)" fill="#0F766E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="maxM" name="سقف حقوق (م.ت)" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* PDF Topic Demand vs Salary Premium Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            تقاضای بازار و میانگین حقوق به تفکیک سرفصل‌های فایل ارائه (LLM، RAG، Fine-tuning و آینده)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            کدام بخش‌های ارائه بیشترین فرصت شغلی و بالاترین حقوق را در بازار کار ایران دارند؟
          </p>
        </div>
        <div className="divide-y divide-slate-200">
          {topicStats.map((item) => (
            <div
              key={item.id}
              className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
            >
              <div className="md:col-span-4">
                <div className="text-sm font-medium text-slate-900">{item.shortTitleFa}</div>
                <div className="text-xs text-slate-500 font-latin">{item.titleEn}</div>
              </div>
              <div className="md:col-span-4">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(4, item.sharePct))}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-700 tabular-nums w-12 text-left">
                    {formatFaNumber(item.sharePct)}٪
                  </span>
                </div>
              </div>
              <div className="md:col-span-2 text-xs text-slate-600 tabular-nums">
                {formatFaNumber(item.count)} موقعیت مرتبط
              </div>
              <div className="md:col-span-2 text-sm font-semibold text-slate-900 tabular-nums text-left">
                {item.medianSalaryM > 0 ? `${formatFaNumber(item.medianSalaryM)} م.ت` : 'توافقی'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* High-Density Job Ledger */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              فهرست موقعیت‌های شغلی ({formatFaNumber(filteredJobs.length)} مورد)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              روی هر ردیف کلیک کنید تا خلاصه شرح شغل و مهارت‌های منطبق با فایل ارائه باز شود
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جست‌وجوی عنوان، مهارت (RAG, LoRA) یا شهر..."
                className="h-9 pr-9 pl-3 w-64 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F766E]/25"
              />
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md">
              <button
                type="button"
                onClick={() => setSortField('daysAgo')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  sortField === 'daysAgo' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                جدیدترین
              </button>
              <button
                type="button"
                onClick={() => setSortField('salary')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  sortField === 'salary' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                بیشترین حقوق
              </button>
            </div>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <div className="text-sm font-medium text-slate-800">
              موقعیت شغلی با فیلترهای انتخابی پیدا نشد.
            </div>
            <p className="text-xs text-slate-500">
              بازه زمانی را به ۳۰ یا ۹۰ روز تغییر دهید یا فیلتر سطح ارشدیت و جست‌وجو را بازنشانی کنید.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="py-3 px-5">عنوان شغل و سازمان</th>
                  <th className="py-3 px-4">سطح و شرایط حضور</th>
                  <th className="py-3 px-4">حقوق اعلامی (ماهانه)</th>
                  <th className="py-3 px-4">مهارت‌های کلیدی</th>
                  <th className="py-3 px-4">زمان انتشار</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredJobs.map((job) => {
                  const isOpen = expandedJobId === job.id;
                  return (
                    <React.Fragment key={job.id}>
                      <tr
                        onClick={() => setExpandedJobId(isOpen ? null : job.id)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-slate-900">{job.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {job.company} · {job.city} · {job.board}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          <span className="font-medium text-slate-900 font-latin">{job.seniority}</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span>{job.workMode}</span>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                          {job.salaryMinM !== null && job.salaryMaxM !== null ? (
                            <span className="font-semibold text-[#0F766E]">
                              {formatFaNumber(job.salaryMinM)} تا {formatFaNumber(job.salaryMaxM)} م.ت
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">توافقی</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 font-latin max-w-xs truncate">
                          {job.skills.slice(0, 4).join(' · ')}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {job.daysAgo === 0 ? 'امروز' : `${formatFaNumber(job.daysAgo)} روز پیش`}
                        </td>
                        <td className="py-3.5 px-4 text-slate-400">
                          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={6} className="px-5 py-4">
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                              <div className="space-y-2 max-w-3xl">
                                <div className="text-xs font-medium text-slate-500">
                                  خلاصه فنی و تطابق با فایل ارائه
                                </div>
                                <p className="text-sm text-slate-700 leading-relaxed">{job.summary}</p>
                                <div className="text-xs text-slate-600 pt-1">
                                  <span className="font-medium text-slate-800">مهارت‌ها: </span>
                                  <span className="font-latin">{job.skills.join(' / ')}</span>
                                </div>
                                <div className="text-xs text-slate-600">
                                  <span className="font-medium text-slate-800">سرفصل‌های مرتبط در PDF: </span>
                                  {job.matchedTopics.map((tid) => TOPIC_MAP[tid]?.titleFa).join(' · ')}
                                </div>
                              </div>
                              <a
                                href={job.url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F766E] bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                              >
                                مشاهده در {job.board}
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
