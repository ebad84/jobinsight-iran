/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BarChart3,
  Code2,
  BookOpen,
  FileSpreadsheet,
  Upload,
  Menu,
  X,
  Presentation,
} from 'lucide-react';
import { DataSourceMode, JobRecord, PdfTopicId, ScraperConfig } from './types/jobs';
import { BENCHMARK_JOBS } from './data/benchmarkDataset';
import { PDF_TOPIC_CLUSTERS } from './data/pdfTopics';
import { AnalyticsView } from './components/AnalyticsView';
import { PythonToolkitView } from './components/PythonToolkitView';
import { ResearchView } from './components/ResearchView';
import { PdfMapperView } from './components/PdfMapperView';
import { PresentationHubView } from './components/PresentationHubView';
import { ImportModal } from './components/ImportModal';

type ActiveSection = 'presentation' | 'analytics' | 'scripts' | 'research' | 'pdf_mapper';

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'presentation',
    label: 'ارائه و متن سخنرانی',
    breadcrumb: 'ارائه تعاملی HTML و متن کامل سخنرانی (داده‌های واقعی)',
    icon: Presentation,
  },
  {
    id: 'analytics',
    label: 'تحلیل بازار و حقوق',
    breadcrumb: 'تحلیل بازار و حقوق (۱ هفته / ۱ ماه / ۳ ماه)',
    icon: BarChart3,
  },
  {
    id: 'scripts',
    label: 'اسکریپت‌های پایتون',
    breadcrumb: 'اسکریپت‌های لاگین و استخراج جاب‌ویژن',
    icon: Code2,
  },
  {
    id: 'research',
    label: 'تحقیق فنی جاب‌ویژن',
    breadcrumb: 'معماری API، ابزارهای آماده و مقایسه سایت‌ها',
    icon: BookOpen,
  },
  {
    id: 'pdf_mapper',
    label: 'نقشه فایل ارائه',
    breadcrumb: 'تطبیق اسلایدهای LLM، RAG و Fine-tuning',
    icon: FileSpreadsheet,
  },
];

const ALL_TOPIC_IDS: PdfTopicId[] = PDF_TOPIC_CLUSTERS.map((c) => c.id);

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('presentation');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [loadingRealDataset, setLoadingRealDataset] = useState(false);

  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>('benchmark');
  const [importedFileName, setImportedFileName] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobRecord[]>(BENCHMARK_JOBS);

  const [scraperConfig, setScraperConfig] = useState<ScraperConfig>({
    selectedTopics: ALL_TOPIC_IDS,
    customKeywords: [],
    lookbackDays: 90,
    maxPagesPerKeyword: 3,
    delaySeconds: 2.5,
    fetchStrategy: 'curl_cffi_api',
    onlyWithSalary: false,
  });

  const handleToggleTopic = (id: PdfTopicId) => {
    const exists = scraperConfig.selectedTopics.includes(id);
    const next = exists
      ? scraperConfig.selectedTopics.filter((t) => t !== id)
      : [...scraperConfig.selectedTopics, id];
    if (next.length === 0) return;
    setScraperConfig((prev) => ({ ...prev, selectedTopics: next }));
  };

  const handleImportedJobs = (newJobs: JobRecord[], label: string) => {
    setJobs(newJobs);
    setDataSourceMode('imported');
    setImportedFileName(label);
    setActiveSection('analytics');
  };

  const handleResetToBenchmark = () => {
    setJobs(BENCHMARK_JOBS);
    setDataSourceMode('benchmark');
    setImportedFileName(null);
  };

  const handleLoadRealDataset = async () => {
    if (dataSourceMode === 'imported' && importedFileName === 'jobs_dataset.json (جاب‌ویژن)') {
      setActiveSection('analytics');
      return;
    }
    setLoadingRealDataset(true);
    try {
      const res = await fetch('/assets/aistudio/jobs_dataset_a8fb6c4e.json');
      if (res.ok) {
        const parsed = await res.json();
        if (Array.isArray(parsed) && parsed.length > 0) {
          setJobs(parsed as JobRecord[]);
          setDataSourceMode('imported');
          setImportedFileName('jobs_dataset.json (جاب‌ویژن)');
          setActiveSection('analytics');
        }
      }
    } finally {
      setLoadingRealDataset(false);
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
        <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
          رصد بازار کار AI ایران
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="بستن منو"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Sidebar Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="ناوبری اصلی">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer Summary */}
      <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
        <div className="font-medium text-slate-700">مبتنی بر ارائه LLM، RAG و Fine-tuning</div>
        <div>
          حالت فعلی:{' '}
          {dataSourceMode === 'benchmark' ? 'داده مرجع جاب‌ویژن' : 'داده واقعی بارگذاری‌شده'}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar (Right in RTL) */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-l border-slate-200 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-64 bg-white border-l border-slate-200 h-full shadow-xl">
            {renderSidebarContent()}
          </div>
          <div
            className="flex-1 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on start + 1 Primary Action on end */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="باز کردن منو"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap hidden sm:inline">جاب‌ویژن</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{currentNav.breadcrumb}</h1>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              بارگذاری فایل JSON/CSV
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeSection === 'presentation' && (
            <PresentationHubView
              onLoadRealDataset={handleLoadRealDataset}
              isLoadingDataset={loadingRealDataset}
              isRealDatasetActive={
                dataSourceMode === 'imported' && importedFileName === 'jobs_dataset.json (جاب‌ویژن)'
              }
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              jobs={jobs}
              dataSourceMode={dataSourceMode}
              importedFileName={importedFileName}
              selectedTopics={scraperConfig.selectedTopics}
              onOpenImport={() => setImportModalOpen(true)}
              onResetToBenchmark={handleResetToBenchmark}
              onGoToScripts={() => setActiveSection('scripts')}
            />
          )}

          {activeSection === 'scripts' && (
            <PythonToolkitView
              config={scraperConfig}
              onChangeConfig={setScraperConfig}
              onOpenImport={() => setImportModalOpen(true)}
            />
          )}

          {activeSection === 'research' && <ResearchView />}

          {activeSection === 'pdf_mapper' && (
            <PdfMapperView
              jobs={jobs}
              selectedTopics={scraperConfig.selectedTopics}
              onToggleTopic={handleToggleTopic}
              onSelectAllTopics={() =>
                setScraperConfig((prev) => ({ ...prev, selectedTopics: ALL_TOPIC_IDS }))
              }
              onGoToScripts={() => setActiveSection('scripts')}
            />
          )}
        </main>
      </div>

      {/* Upload / Paste DevTools JSON Modal */}
      <ImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImported={handleImportedJobs}
      />
    </div>
  );
}
