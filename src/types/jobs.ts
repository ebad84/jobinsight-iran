export type TimeWindow = '7d' | '30d' | '90d';

export type SeniorityLevel = 'Junior' | 'Mid' | 'Senior' | 'Lead';

export type WorkMode = 'حضوری' | 'ترکیبی' | 'دورکاری';

export type DataSourceMode = 'benchmark' | 'imported';

export type PdfTopicId =
  | 'llm_core'
  | 'rag_vector'
  | 'finetuning_peft'
  | 'hybrid_enterprise'
  | 'agentic_ai'
  | 'multimodal_graphrag'
  | 'slm_edge';

export interface PdfTopicCluster {
  id: PdfTopicId;
  slideNumbers: string;
  titleFa: string;
  titleEn: string;
  summaryFa: string;
  searchKeywordsEn: string[];
  searchKeywordsFa: string[];
  iranianJobTitles: string[];
  coreTools: string[];
}

export interface JobRecord {
  id: string;
  title: string;
  company: string;
  board: 'JobVision' | 'Jobinja' | 'Quera' | 'IranTalent' | 'Other';
  city: string;
  workMode: WorkMode;
  seniority: SeniorityLevel;
  /** Monthly salary in Million Toman (null if توافقی / undisclosed) */
  salaryMinM: number | null;
  salaryMaxM: number | null;
  salaryRawText: string;
  /** ISO date string YYYY-MM-DD */
  postedDate: string;
  /** Days ago relative to reference date */
  daysAgo: number;
  skills: string[];
  matchedTopics: PdfTopicId[];
  url: string;
  summary: string;
}

export interface ScraperConfig {
  selectedTopics: PdfTopicId[];
  customKeywords: string[];
  lookbackDays: 7 | 30 | 90;
  maxPagesPerKeyword: number;
  delaySeconds: number;
  fetchStrategy: 'curl_cffi_api' | 'playwright_intercept';
  onlyWithSalary: boolean;
}

export interface WindowMetrics {
  window: TimeWindow;
  labelFa: string;
  totalJobs: number;
  dailyVelocity: number;
  withSalaryCount: number;
  salaryDisclosureRate: number;
  medianSalaryM: number | null;
  p25SalaryM: number | null;
  p75SalaryM: number | null;
  meanSalaryM: number | null;
  remoteOrHybridRate: number;
  topTopicId: PdfTopicId | null;
  highestPayingTopicId: PdfTopicId | null;
}
