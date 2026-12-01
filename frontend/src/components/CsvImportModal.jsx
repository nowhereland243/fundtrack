import React, { useState, useRef } from 'react';
import {
  X,
  ArrowLeft,
  Upload,
  ShieldCheck,
  FileText,
  Sparkles,
  Download,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trash2,
  GripVertical,
} from 'lucide-react';
import {
  buildAnalyticsDataFromCsvFiles,
  generateSyntheticStatement,
  buildSyntheticStatementPdfBlob,
} from '../data/csvParser';
import { useModalBackClose } from '../utils/useModalBackClose';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file

export function CsvImportModal({ isOpen, onClose, onImportComplete }) {
  const [isDraggingOverDropzone, setIsDraggingOverDropzone] = useState(false);
  const [syntheticStatement, setSyntheticStatement] = useState(null);
  const [parsedResult, setParsedResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [rememberOnDevice, setRememberOnDevice] = useState(false);
  const fileInputRef = useRef(null);

  useModalBackClose(isOpen, onClose);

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
          throw new Error(`Unsupported file "${f.name}". Please drop .csv exports or drag the generated Synthetic Statement card.`);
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

  const handleGenerateStatement = () => {
    setErrorMsg('');
    const stmt = generateSyntheticStatement(Date.now());
    setSyntheticStatement(stmt);
  };

  const handleParseSynthetic = (stmtOverride = null) => {
    const stmt = stmtOverride || syntheticStatement || generateSyntheticStatement();
    if (!syntheticStatement) setSyntheticStatement(stmt);
    setErrorMsg('');
    const analytics = buildAnalyticsDataFromCsvFiles([
      { name: stmt.filename, content: stmt.csvText },
    ]);
    setParsedResult(analytics);
  };

  const handleDownloadPdf = () => {
    const stmt = syntheticStatement || generateSyntheticStatement();
    const blob = buildSyntheticStatementPdfBlob(stmt);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = stmt.pdfFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleStatementDragStart = (e) => {
    if (!syntheticStatement) return;
    e.dataTransfer.setData('application/x-fundtrack-synthetic', syntheticStatement.id);
    e.dataTransfer.setData('text/plain', syntheticStatement.filename);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOverDropzone(false);

    const syntheticId = e.dataTransfer?.getData('application/x-fundtrack-synthetic');
    if (syntheticId) {
      handleParseSynthetic();
      return;
    }

    if (e.dataTransfer?.files?.length) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleApply = () => {
    if (!parsedResult) return;
    onImportComplete(parsedResult, { rememberOnDevice });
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
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="relative w-full max-w-3xl max-h-[92dvh] rounded-[24px] sm:rounded-[28px] border border-white/15 bg-[#0D1A10]/95 shadow-2xl backdrop-blur-2xl overflow-hidden flex flex-col">
        {/* Pinned Header */}
        <div className="flex-shrink-0 flex items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-lime-400" />
                <span>Back</span>
              </button>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-lime-400/30 text-[10px] sm:text-[11px] font-mono text-lime-300 whitespace-nowrap overflow-hidden text-ellipsis">
                <ShieldCheck className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                <span className="truncate">100% In-Browser &bull; Zero Real Data</span>
              </div>
            </div>
            <h2 id="csv-import-title" className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Interactive Statement Sandbox
            </h2>
            <p className="text-[11px] sm:text-xs text-emerald-200/70 mt-0.5 line-clamp-2 sm:line-clamp-none">
              In production, FundTrack syncs automatically via Plaid or SimpleFIN. Want to test ingestion safely first? Generate a synthetic bank statement PDF below and drag it in.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statement sandbox modal"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200/80 hover:text-white transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Step 1: 1-Click Synthetic PDF Statement Generator */}
          <div className="rounded-2xl border border-white/15 bg-black/30 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-lime-400/15 border border-lime-400/30 text-lime-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">
                    Step 1: Generate a Synthetic Bank Statement (Zero PII)
                  </div>
                  <div className="text-[11px] text-emerald-200/65">
                    Creates a realistic 3-month statement preview + downloadable PDF without touching your real bank data.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateStatement}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{syntheticStatement ? 'Regenerate Statement' : 'Generate Synthetic Statement'}</span>
                </button>
              </div>
            </div>

            {/* Visual PDF Statement Preview (Draggable!) */}
            {syntheticStatement && (
              <div
                data-testid="synthetic-pdf-preview"
                draggable
                onDragStart={handleStatementDragStart}
                className="rounded-2xl border border-lime-400/40 bg-slate-100 text-slate-900 p-4 shadow-xl cursor-grab active:cursor-grabbing select-none space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-300">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <GripVertical className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-900 text-lime-300 whitespace-nowrap flex-shrink-0">
                      PDF &bull; SYNTHETIC STATEMENT
                    </span>
                    <span className="text-xs font-bold text-slate-900 whitespace-nowrap">
                      {syntheticStatement.accountName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-[11px] font-semibold text-slate-800 transition-colors cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleParseSynthetic(syntheticStatement)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                    >
                      <span>Parse Statement</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600">
                  <span>Period: {syntheticStatement.statementPeriod}</span>
                  <span>
                    {syntheticStatement.txCount} consumer txs &bull; Total:{' '}
                    <strong className="text-slate-900">
                      ${syntheticStatement.totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </strong>
                  </span>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 text-[11px] font-mono max-h-36 overflow-y-auto">
                  {syntheticStatement.rows.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between px-3 py-1.5 gap-2">
                      <span className="text-slate-500 flex-shrink-0">{tx.date}</span>
                      <span className="text-slate-800 font-semibold truncate flex-1">{tx.payee}</span>
                      <span className="text-emerald-700 hidden sm:inline">{tx.category}</span>
                      <span className="text-slate-900 font-bold flex-shrink-0">
                        ${Number(tx.amount).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="text-[11px] font-mono text-emerald-800 flex flex-wrap items-center justify-between gap-2">
                  <span>Drag this PDF statement card into the dropzone below (or click Parse Statement)</span>
                  <span className="text-slate-500 whitespace-nowrap flex-shrink-0">0 real PII</span>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOverDropzone(true);
            }}
            onDragLeave={() => setIsDraggingOverDropzone(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-all cursor-pointer ${
              isDraggingOverDropzone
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
            <div className="w-11 h-11 rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center mx-auto mb-2.5">
              <Upload className="w-5 h-5 text-lime-400" />
            </div>
            <p className="text-sm font-semibold text-white">
              {isReading
                ? 'Parsing in browser...'
                : 'Step 2: Drop the Synthetic Statement Card here (or an optional local .csv)'}
            </p>
            <p className="text-xs text-emerald-200/60 mt-1">
              100% client-side parsing &bull; Auto-detects Chase, Amex, BoA &amp; generic exports
            </p>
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
                    Ready to Explore ({meta.fileCount} {meta.fileCount === 1 ? 'statement' : 'statements'})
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

        {/* Pinned Footer */}
        <div className="flex-shrink-0 flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4 border-t border-white/10 bg-black/20">
          <label className="inline-flex items-center gap-2 text-[11px] text-emerald-200/80 font-mono cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberOnDevice}
              onChange={(e) => setRememberOnDevice(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-white/20 bg-black/40 accent-lime-400 cursor-pointer"
            />
            <span>Remember on this device (IndexedDB)</span>
          </label>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-100 cursor-pointer whitespace-nowrap flex-shrink-0"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!parsedResult}
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-neutral-950 transition-all cursor-pointer whitespace-nowrap flex-shrink-0"
            >
              <span>Explore in Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
