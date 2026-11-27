import { JobRecord, PdfTopicId, SeniorityLevel, TimeWindow, WindowMetrics } from '../types/jobs';
import { PDF_TOPIC_CLUSTERS } from '../data/pdfTopics';

export function windowToDays(window: TimeWindow): number {
  if (window === '7d') return 7;
  if (window === '30d') return 30;
  return 90;
}

export function windowLabelFa(window: TimeWindow): string {
  if (window === '7d') return '۷ روز اخیر (۱ هفته)';
  if (window === '30d') return '۳۰ روز اخیر (۱ ماه)';
  return '۹۰ روز اخیر (۳ ماه)';
}

export function jobMidSalary(job: JobRecord): number | null {
  if (job.salaryMinM !== null && job.salaryMaxM !== null) {
    return (job.salaryMinM + job.salaryMaxM) / 2;
  }
  if (job.salaryMinM !== null) return job.salaryMinM;
  if (job.salaryMaxM !== null) return job.salaryMaxM;
  return null;
}

export function percentile(sortedValues: number[], p: number): number | null {
  if (sortedValues.length === 0) return null;
  if (sortedValues.length === 1) return Math.round(sortedValues[0]);
  const index = (p / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return Math.round(sortedValues[lower]);
  const weight = index - lower;
  return Math.round(sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight);
}

export function computeWindowMetrics(allJobs: JobRecord[], window: TimeWindow): WindowMetrics {
  const maxDays = windowToDays(window);
  const subset = allJobs.filter((j) => j.daysAgo <= maxDays);
  const totalJobs = subset.length;

  const salaries = subset
    .map(jobMidSalary)
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);

  const withSalaryCount = salaries.length;
  const salaryDisclosureRate = totalJobs > 0 ? Math.round((withSalaryCount / totalJobs) * 100) : 0;
  const medianSalaryM = percentile(salaries, 50);
  const p25SalaryM = percentile(salaries, 25);
  const p75SalaryM = percentile(salaries, 75);
  const meanSalaryM =
    salaries.length > 0 ? Math.round(salaries.reduce((sum, v) => sum + v, 0) / salaries.length) : null;

  const remoteOrHybridCount = subset.filter((j) => j.workMode === 'دورکاری' || j.workMode === 'ترکیبی').length;
  const remoteOrHybridRate = totalJobs > 0 ? Math.round((remoteOrHybridCount / totalJobs) * 100) : 0;

  // Topic counts and median salary per topic
  const topicCounts: Record<string, number> = {};
  const topicSalaries: Record<string, number[]> = {};
  for (const job of subset) {
    const mid = jobMidSalary(job);
    for (const t of job.matchedTopics) {
      topicCounts[t] = (topicCounts[t] ?? 0) + 1;
      if (mid !== null) {
        if (!topicSalaries[t]) topicSalaries[t] = [];
        topicSalaries[t].push(mid);
      }
    }
  }

  let topTopicId: PdfTopicId | null = null;
  let maxCount = 0;
  for (const [tid, count] of Object.entries(topicCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topTopicId = tid as PdfTopicId;
    }
  }

  let highestPayingTopicId: PdfTopicId | null = null;
  let maxMed = 0;
  for (const [tid, vals] of Object.entries(topicSalaries)) {
    const sorted = [...vals].sort((a, b) => a - b);
    const med = percentile(sorted, 50) ?? 0;
    if (med > maxMed) {
      maxMed = med;
      highestPayingTopicId = tid as PdfTopicId;
    }
  }

  return {
    window,
    labelFa: windowLabelFa(window),
    totalJobs,
    dailyVelocity: Number((totalJobs / maxDays).toFixed(2)),
    withSalaryCount,
    salaryDisclosureRate,
    medianSalaryM,
    p25SalaryM,
    p75SalaryM,
    meanSalaryM,
    remoteOrHybridRate,
    topTopicId,
    highestPayingTopicId,
  };
}

export interface SeniorityBandStat {
  seniority: SeniorityLevel;
  labelFa: string;
  count: number;
  minM: number;
  medianM: number;
  maxM: number;
}

const SENIORITY_LABELS: Record<SeniorityLevel, string> = {
  Junior: 'کارشناس / Junior',
  Mid: 'میان‌رده / Mid-Level',
  Senior: 'ارشد / Senior',
  Lead: 'سرپرست / Lead',
};

export function computeSeniorityStats(jobs: JobRecord[]): SeniorityBandStat[] {
  const levels: SeniorityLevel[] = ['Junior', 'Mid', 'Senior', 'Lead'];
  return levels.map((lvl) => {
    const matching = jobs.filter((j) => j.seniority === lvl);
    const mids = matching
      .map(jobMidSalary)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);
    const mins = matching.map((j) => j.salaryMinM).filter((v): v is number => v !== null);
    const maxs = matching.map((j) => j.salaryMaxM).filter((v): v is number => v !== null);

    return {
      seniority: lvl,
      labelFa: SENIORITY_LABELS[lvl],
      count: matching.length,
      minM: mins.length > 0 ? Math.min(...mins) : 0,
      medianM: percentile(mids, 50) ?? 0,
      maxM: maxs.length > 0 ? Math.max(...maxs) : 0,
    };
  });
}

export interface TopicDemandStat {
  id: PdfTopicId;
  shortTitleFa: string;
  titleEn: string;
  count: number;
  sharePct: number;
  medianSalaryM: number;
}

const SHORT_TOPIC_LABELS: Record<PdfTopicId, string> = {
  llm_core: 'مدل زبانی (LLM)',
  rag_vector: 'معماری RAG و برداری',
  finetuning_peft: 'Fine-tuning و LoRA',
  hybrid_enterprise: 'معماری ترکیبی / LLMOps',
  agentic_ai: 'ایجنت هوشمند (Agentic)',
  multimodal_graphrag: 'Multimodal و GraphRAG',
  slm_edge: 'مدل کوچک و Edge AI',
};

export function computeTopicDemandStats(jobs: JobRecord[]): TopicDemandStat[] {
  const total = jobs.length || 1;
  return PDF_TOPIC_CLUSTERS.map((cluster) => {
    const matching = jobs.filter((j) => j.matchedTopics.includes(cluster.id));
    const mids = matching
      .map(jobMidSalary)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);
    return {
      id: cluster.id,
      shortTitleFa: SHORT_TOPIC_LABELS[cluster.id],
      titleEn: cluster.titleEn,
      count: matching.length,
      sharePct: Math.round((matching.length / total) * 100),
      medianSalaryM: percentile(mids, 50) ?? 0,
    };
  }).sort((a, b) => b.count - a.count);
}

export interface TrendBucket {
  label: string;
  count: number;
  medianSalaryM: number;
}

export function computeTrendSeries(jobs: JobRecord[], window: TimeWindow): TrendBucket[] {
  if (window === '7d') {
    const buckets: TrendBucket[] = [];
    for (let d = 6; d >= 0; d--) {
      const dayJobs = jobs.filter((j) => j.daysAgo === d);
      const mids = dayJobs.map(jobMidSalary).filter((v): v is number => v !== null).sort((a, b) => a - b);
      buckets.push({
        label: d === 0 ? 'امروز' : `${d} روز پیش`,
        count: dayJobs.length,
        medianSalaryM: percentile(mids, 50) ?? 0,
      });
    }
    return buckets;
  }

  if (window === '30d') {
    // 4 weekly buckets
    const ranges = [
      { label: 'هفته ۴ (۲۲-۳۰ روز پیش)', min: 22, max: 30 },
      { label: 'هفته ۳ (۱۵-۲۱ روز پیش)', min: 15, max: 21 },
      { label: 'هفته ۲ (۸-۱۴ روز پیش)', min: 8, max: 14 },
      { label: 'هفته ۱ (۰-۷ روز پیش)', min: 0, max: 7 },
    ];
    return ranges.map((r) => {
      const sub = jobs.filter((j) => j.daysAgo >= r.min && j.daysAgo <= r.max);
      const mids = sub.map(jobMidSalary).filter((v): v is number => v !== null).sort((a, b) => a - b);
      return {
        label: r.label,
        count: sub.length,
        medianSalaryM: percentile(mids, 50) ?? 0,
      };
    });
  }

  // 90d -> 6 bi-weekly buckets
  const ranges = [
    { label: '۷۶-۹۰ روز پیش', min: 76, max: 90 },
    { label: '۶۱-۷۵ روز پیش', min: 61, max: 75 },
    { label: '۴۶-۶۰ روز پیش', min: 46, max: 60 },
    { label: '۳۱-۴۵ روز پیش', min: 31, max: 45 },
    { label: '۱۶-۳۰ روز پیش', min: 16, max: 30 },
    { label: '۰-۱۵ روز پیش', min: 0, max: 15 },
  ];
  return ranges.map((r) => {
    const sub = jobs.filter((j) => j.daysAgo >= r.min && j.daysAgo <= r.max);
    const mids = sub.map(jobMidSalary).filter((v): v is number => v !== null).sort((a, b) => a - b);
    return {
      label: r.label,
      count: sub.length,
      medianSalaryM: percentile(mids, 50) ?? 0,
    };
  });
}

export function formatFaNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('fa-IR').format(value);
}

export function jobsToCsv(jobs: JobRecord[]): string {
  const header = [
    'id',
    'title',
    'company',
    'board',
    'city',
    'work_mode',
    'seniority',
    'salary_min_m',
    'salary_max_m',
    'salary_raw_text',
    'posted_date',
    'days_ago',
    'skills',
    'matched_topics',
    'url',
  ].join(',');

  const escape = (v: string | number | null) => {
    if (v === null) return '';
    const s = String(v).replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = jobs.map((j) =>
    [
      escape(j.id),
      escape(j.title),
      escape(j.company),
      escape(j.board),
      escape(j.city),
      escape(j.workMode),
      escape(j.seniority),
      escape(j.salaryMinM),
      escape(j.salaryMaxM),
      escape(j.salaryRawText),
      escape(j.postedDate),
      escape(j.daysAgo),
      escape(j.skills.join('; ')),
      escape(j.matchedTopics.join('; ')),
      escape(j.url),
    ].join(',')
  );

  return '\uFEFF' + [header, ...rows].join('\n');
}
