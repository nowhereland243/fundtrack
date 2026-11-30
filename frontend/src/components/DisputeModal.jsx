import React, { useState, useMemo } from 'react';
import { X, AlertTriangle, Copy, Check, Mail, ShieldAlert } from 'lucide-react';
import { useModalBackClose } from '../utils/useModalBackClose';

const REASONS = [
  {
    id: 'inquiry',
    title: 'Verify / Inquire About Charge',
    desc: 'Request merchant or statement clarification before escalating to a formal dispute.',
    subjectPrefix: 'Transaction Inquiry',
  },
  {
    id: 'fraud',
    title: 'Suspected Fraud / Unauthorized Charge',
    desc: 'I did not initiate or authorize this transaction on my card.',
    subjectPrefix: 'Unauthorized Charge Dispute',
  },
  {
    id: 'amount',
    title: 'Incorrect Charge Amount',
    desc: 'The settlement amount differs from the receipt provided by the merchant.',
    subjectPrefix: 'Billing Amount Discrepancy',
  },
  {
    id: 'subscription',
    title: 'Unrecognized or Cancelled Recurring Charge',
    desc: 'Recurring auto-renewal that was previously cancelled or unauthorized.',
    subjectPrefix: 'Cancelled Subscription Charge Dispute',
  },
  {
    id: 'mismatch',
    title: 'Merchant Identity / Description Mismatch',
    desc: 'The statement descriptor does not match a recognized purchase.',
    subjectPrefix: 'Unrecognized Merchant Inquiry',
  },
];

export default function DisputeModal({ transaction, isOpen, onClose }) {
  const [selectedReason, setSelectedReason] = useState('inquiry');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  useModalBackClose(isOpen, onClose);

  const activeReason = REASONS.find((r) => r.id === selectedReason) || REASONS[0];

  const draftSubject = useMemo(() => {
    if (!transaction) return '';
    const merchant = transaction.payee || 'Merchant';
    const amt = Number(transaction.amount || 0).toFixed(2);
    return `${activeReason.subjectPrefix}: ${merchant} ($${amt} on ${transaction.date || 'N/A'})`;
  }, [activeReason, transaction]);

  const draftBody = useMemo(() => {
    if (!transaction) return '';
    const merchant = transaction.payee || 'Unknown Merchant';
    const account = transaction.account || '[Your Card / Account]';
    const amt = Number(transaction.amount || 0).toFixed(2);
    const date = transaction.date || '[Transaction Date]';
    const postedNotes = typeof transaction.notes === 'string' && transaction.notes.trim()
      ? `- Notes / Reference: ${transaction.notes.trim()}`
      : null;
    const extra = notes.trim() ? `\nAdditional Context:\n${notes.trim()}\n` : '';
    const openingLine = activeReason.id === 'inquiry'
      ? 'I am writing to inquire about and verify the following posted transaction:'
      : 'I am writing to formally dispute the following posted transaction:';
    const closingLine = activeReason.id === 'inquiry'
      ? 'Please share any itemized receipt details or merchant billing clarification for this posted charge.'
      : 'Please investigate this charge, advise on any required supporting documents, and confirm once a dispute case number has been opened.';

    return [
      activeReason.id === 'inquiry' ? 'Hello Support / Cardholder Team,' : 'Hello Cardholder Disputes Team,',
      '',
      openingLine,
      `- Merchant: ${merchant}`,
      `- Account: ${account}`,
      `- Transaction Date: ${date}`,
      `- Amount: $${amt}`,
      postedNotes,
      `- Reason: ${activeReason.title} — ${activeReason.desc}`,
      extra,
      closingLine,
      '',
      'Thank you,',
      '[Your Name]',
    ]
      .filter((line) => line !== null)
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }, [activeReason, transaction, notes]);

  if (!isOpen || !transaction) return null;

  const merchantLabel = transaction.payee || 'Unknown Merchant';
  const accountLabel = transaction.account || '';
  const amountNum = Number(transaction.amount || 0);

  const handleCopy = async () => {
    const fullText = `Subject: ${draftSubject}\n\n${draftBody}`;
    try {
      await navigator.clipboard.writeText(fullText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = fullText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(draftSubject)}&body=${encodeURIComponent(draftBody)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92dvh] bg-[#0B180E] border border-white/10 rounded-[24px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0E1F13]/90">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-300 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">Draft Bank Dispute Letter</h3>
              <p className="text-xs text-emerald-200/70">Prepare a structured inquiry for your card issuer</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-emerald-200/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 no-scrollbar">
          {/* Honesty Notice */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-2.5 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              FundTrack does not submit disputes to your bank. Copy this draft and submit it through your card issuer&apos;s official dispute portal.
            </span>
          </div>

          {/* Transaction Summary */}
          <div className="p-4 rounded-2xl bg-[#071009] border border-white/10 flex items-center justify-between gap-4 text-sm">
            <div className="min-w-0">
              <div className="font-semibold text-white truncate">{merchantLabel}</div>
              {accountLabel && (
                <div className="text-xs font-mono text-emerald-200/60 truncate">{accountLabel}</div>
              )}
            </div>
            <div className="text-right shrink-0">
              <div className="font-bold text-white font-mono">-${amountNum.toFixed(2)}</div>
              <div className="text-xs text-emerald-200/60 font-mono">{transaction.date}</div>
            </div>
          </div>

          {/* Reason Selector */}
          <div className="space-y-2">
            <label className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/70">
              Inquiry or Dispute Reason
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {REASONS.map((r) => {
                const active = selectedReason === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReason(r.id)}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      active
                        ? 'bg-lime-400/10 border-lime-400/50 text-white'
                        : 'bg-white/5 border-white/10 text-emerald-100/80 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-semibold">{r.title}</div>
                    <div className="text-[11px] text-emerald-200/60 mt-0.5">{r.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/70">
              Additional Details (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Add order numbers, cancellation date, or receipt notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs p-3 rounded-xl bg-[#071009] border border-white/15 text-white placeholder-emerald-200/40 focus:border-lime-400/60 outline-none transition"
            />
          </div>

          {/* Draft Preview */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/70">
              Generated Draft
            </label>
            <pre className="p-4 rounded-2xl bg-[#071009] border border-white/10 text-xs font-mono text-emerald-100/90 whitespace-pre-wrap leading-relaxed select-all">
              {`Subject: ${draftSubject}\n\n${draftBody}`}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#0E1F13]/90 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-emerald-200/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            Close
          </button>
          <a
            href={mailtoHref}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
          >
            <Mail className="w-3.5 h-3.5 text-emerald-400" />
            <span>Open in Mail</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="px-5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied Draft!' : 'Copy Draft'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
