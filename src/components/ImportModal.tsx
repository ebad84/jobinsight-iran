import React, { useRef, useState } from 'react';
import { Upload, X, FileJson, AlertCircle } from 'lucide-react';
import { JobRecord } from '../types/jobs';
import { parseUploadedJobs } from '../data/benchmarkDataset';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported: (jobs: JobRecord[], sourceLabel: string) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImported }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'file' | 'paste'>('file');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = parseUploadedJobs(content, file.name);
      if (result.error) {
        setError(result.error);
        return;
      }
      onImported(result.jobs, file.name);
      onClose();
    };
    reader.onerror = () => {
      setError('خطا در خواندن فایل انتخاب‌شده.');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = parseUploadedJobs(pasteText, 'pasted.json');
    if (result.error) {
      setError(result.error);
      return;
    }
    onImported(result.jobs, 'داده JSON جای‌گذاری‌شده');
    setPasteText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-xl overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="import-modal-title" className="text-base font-semibold text-slate-900">
              بارگذاری داده‌های واقعی جاب‌ویژن
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              پشتیبانی از خروجی اسکریپت پایتون (JSON / CSV) و پاسخ خام JobPost/List از تب Network مرورگر
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-md">
            <button
              type="button"
              onClick={() => {
                setActiveTab('file');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === 'file' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              آپلود فایل JSON یا CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('paste');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === 'paste' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              جای‌گذاری JSON مستقیم از DevTools
            </button>
          </div>

          {activeTab === 'file' ? (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-[#0F766E] hover:bg-slate-50/70 transition-colors cursor-pointer space-y-2"
              >
                <Upload className="w-7 h-7 text-slate-400 mx-auto" />
                <div className="text-sm font-medium text-slate-800">
                  برای انتخاب فایل کلیک کنید
                </div>
                <div className="text-xs text-slate-500">
                  فایل <span className="font-mono-code">output/jobs_dataset.json</span>،{' '}
                  <span className="font-mono-code">jobs_dataset.csv</span> یا فایل{' '}
                  <span className="font-mono-code">.har</span> مرورگر
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv,.har,.txt,application/json,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              <div className="text-xs text-slate-500 leading-relaxed">
                تمام پردازش‌ها به‌صورت کاملاً محلی در مرورگر شما انجام می‌شود و هیچ اطلاعات حساب کاربری یا
                توکنی آپلود نمی‌شود.
              </div>
            </div>
          ) : (
            <form onSubmit={handlePasteSubmit} className="space-y-3">
              <label className="block text-xs text-slate-600 leading-relaxed">
                پاسخ JSON دریافتی از <span className="font-mono-code text-slate-800">candidateapi.jobvision.ir/api/v1/JobPost/List</span> یا محتوای فایل{' '}
                <span className="font-mono-code text-slate-800">jobs_dataset.json</span> را اینجا جای‌گذاری کنید:
              </label>
              <textarea
                rows={7}
                dir="ltr"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder='{"data": {"jobPosts": [...]}}  or  [{"id": "...", "title": "...", ...}]'
                className="w-full p-3 text-xs font-mono-code bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F766E]/25"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5" />
                  پردازش و نمایش در داشبورد
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
