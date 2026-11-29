import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  ShieldCheck,
  FileSpreadsheet,
  Sparkles,
  Download,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import {
  buildAnalyticsDataFromCsvFiles,
  SAMPLE_CSV_CONTENT,
} from '../data/csvParser';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file

export function CsvImportModal({ isOpen, onClose, onImportComplete }) {
  const [isDragging, setIsDragging] = useState(false);
  const [parsedResult, setParsedResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isReading, setIsReading] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const processFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    setErrorMsg('');
    setIsReading(true);

    try {
      const validFiles = [];
      for (const f of incoming) {
        if (!f.name.toLowerCase().endsWith('.csv') && f.type !== 'text/csv') {
          throw new Error(`Unsupported file "${f.name}". Please upload .csv bank exports.`);
        }
        if (f.size > MAX_FILE_SIZE_BYTES) {
          throw new Error(`"${f.name}" exceeds the 10 MB in-browser safety limit.`);
        }
        const content = await f.text();
        validFiles.push({ name: f.name, content });
      }

      const analytics = buildAnalyticsDataFromCsvFiles(validFiles);
      if (!analytics.allTransactions || analytics.allTransactions.length === 0) {
        throw new Error(
          'No spending transactions were detected. Make sure your CSV includes Date, Description/Payee, and Amount or Debit columns.'
        );
      }

      setParsedResult(analytics);
    } catch (err) {
      setParsedResult(null);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse CSV file.');
    } finally {
      setIsReading(false);
    }
  };

  const handleLoadSample = () => {
    setErrorMsg('');
    const analytics = buildAnalyticsDataFromCsvFiles([
      { name: 'chase_sapphire_sample.csv', content: SAMPLE_CSV_CONTENT },
    ]);
    setParsedResult(analytics);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fundtrack_sample_chase.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleApply = () => {
    if (!parsedResult) return;
    onImportComplete(parsedResult);
    setParsedResult(null);
    setErrorMsg('');
    onClose();
  };

  const handleClear = () => {
    setParsedResult(null);
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const meta = parsedResult?.importMeta;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="relative w-full max-w-2xl rounded-[28px] border border-white/15 bg-[#0D1A10]/95 shadow-2xl backdrop-blur-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-lime-400/30 text-[11px] font-mono text-lime-300 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-lime-400" />
              <span>100% Local in Browser &bull; Never Uploaded &bull; Zero Network Requests</span>
            </div>
            <h2 id="csv-import-title" className="text-xl font-bold text-white tracking-tight">
              Try FundTrack With Your Own CSV
            </h2>
            <p className="text-xs text-emerald-200/70 mt-1">
              Drop one or more Chase, Amex, Bank of America, or generic bank CSV exports. Everything parses in memory on your device.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CSV import modal"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-7 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-lime-400 bg-lime-400/10'
                : 'border-white/15 bg-white/[0.03] hover:border-lime-400/45 hover:bg-white/[0.05]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              multiple
              className="hidden"
              onChange={(e) => processFiles(e.target.files)}
            />
            <div className="w-12 h-12 rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center mx-auto mb-3">
              <Upload className="w-5 h-5 text-lime-400" />
            </div>
            <p className="text-sm font-semibold text-white">
              {isReading ? 'Parsing CSV in browser...' : 'Drop bank CSV files here, or click to browse'}
            </p>
            <p className="text-xs text-emerald-200/60 mt-1">
              Auto-detects Chase, Amex, Bank of America, and standard Debit/Credit CSVs &bull; Multi-file dedupe included
            </p>
          </div>

          {/* Sample Helpers */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-2 text-xs text-emerald-200/80">
              <FileSpreadsheet className="w-4 h-4 text-lime-400 flex-shrink-0" />
              <span>No export handy? Test instant in-browser parsing with a 3-month sample CSV.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-100 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime-400/15 hover:bg-lime-400/25 border border-lime-400/40 text-xs font-semibold text-lime-300 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                <span>Load Sample CSV</span>
              </button>
            </div>
          </div>

          {/* Error State */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Preview */}
          {parsedResult && meta && (
            <div className="rounded-2xl border border-lime-400/35 bg-[#132516]/80 p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-lime-400" />
                  <span className="text-sm font-bold text-white">
                    Ready to Explore ({meta.fileCount} {meta.fileCount === 1 ? 'file' : 'files'})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-200/70 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-[10px] uppercase text-emerald-200/60">Transactions</div>
                  <div className="text-base font-bold text-white mt-0.5">{meta.txCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-[10px] uppercase text-emerald-200/60">Total Spend</div>
                  <div className="text-base font-bold text-lime-400 mt-0.5">
                    ${meta.totalSpend.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-[10px] uppercase text-emerald-200/60">Months</div>
                  <div className="text-base font-bold text-white mt-0.5">{meta.monthsCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-[10px] uppercase text-emerald-200/60">Payments Skipped</div>
                  <div className="text-base font-bold text-emerald-300 mt-0.5">{meta.skippedCount}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-emerald-200/70">
                <span>Detected:</span>
                {meta.detectedFormats.map((fmt) => (
                  <span
                    key={fmt}
                    className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-white"
                  >
                    {fmt}
                  </span>
                ))}
                <span className="ml-auto text-emerald-300/80 truncate max-w-xs">
                  {meta.fileNames.join(', ')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-white/10 bg-black/20">
          <span className="text-[11px] text-emerald-200/60 font-mono">
            Transfers, card autopays &amp; duplicates are automatically filtered out.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!parsedResult}
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-neutral-950 transition-all cursor-pointer"
            >
              <span>Explore My Spending (6 Chapters)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
