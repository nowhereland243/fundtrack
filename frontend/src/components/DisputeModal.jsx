import React, { useState } from 'react';
import { X, AlertTriangle, ShieldCheck, CheckCircle2, ChevronRight } from 'lucide-react';

export default function DisputeModal({ transaction, isOpen, onClose }) {
  const [selectedReason, setSelectedReason] = useState('mismatch');
  const [submitted, setSubmitted] = useState(false);
  const [notes, setNotes] = useState('');

  if (!isOpen || !transaction) return null;

  const reasons = [
    {
      id: 'mismatch',
      title: 'Merchant Identity Mismatch',
      desc: 'The real-world merchant does not match the clean brand assigned by the merchant intelligence system.'
    },
    {
      id: 'fraud',
      title: 'Suspected Fraud / Unauthorized Charge',
      desc: 'I did not initiate or authorize this transaction on my card.'
    },
    {
      id: 'amount',
      title: 'Incorrect Charge Amount',
      desc: 'The settlement amount differs from the receipt provided by merchant.'
    },
    {
      id: 'subscription',
      title: 'Unrecognized Recurring Subscription',
      desc: 'Recurring auto-renewal that was previously cancelled or unauthorized.'
    }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      // Auto close after 2.5s
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1500);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-neutral-900">Dispute Transaction</h3>
              <p className="text-xs text-neutral-500">Merchant Ground Truth &amp; Network Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-semibold text-neutral-900">Dispute Registered with Network</h4>
            <p className="text-sm text-neutral-600 max-w-sm mx-auto">
              Your inquiry for <strong>{transaction.merchantName}</strong> (${transaction.amount.toFixed(2)}) has been logged into the financial forensic audit ledger. Provisional credit applied.
            </p>
            <div className="text-xs font-mono text-neutral-400">
              Audit Token: FT-DISP-{Math.random().toString(36).substring(2, 9).toUpperCase()}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Transaction summary card */}
            <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/80 flex items-center justify-between text-sm">
              <div>
                <div className="font-semibold text-neutral-900">{transaction.merchantName}</div>
                <div className="text-xs font-mono text-neutral-500">{transaction.rawDescriptor}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-neutral-900">-${transaction.amount.toFixed(2)}</div>
                <div className="text-xs text-neutral-500">{transaction.date}</div>
              </div>
            </div>

            {/* Reason selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Select Dispute Reason
              </label>
              <div className="space-y-2">
                {reasons.map((r) => (
                  <label
                    key={r.id}
                    onClick={() => setSelectedReason(r.id)}
                    className={`flex items-start p-3 rounded-xl border cursor-pointer transition ${
                      selectedReason === r.id
                        ? 'border-neutral-900 bg-neutral-900/5 ring-1 ring-neutral-900'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="disputeReason"
                      value={r.id}
                      checked={selectedReason === r.id}
                      onChange={() => setSelectedReason(r.id)}
                      className="mt-0.5 text-neutral-900 focus:ring-neutral-900 h-4 w-4"
                    />
                    <div className="ml-3 text-left">
                      <div className="text-sm font-medium text-neutral-900">{r.title}</div>
                      <div className="text-xs text-neutral-500 mt-0.5">{r.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Additional Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-700">
                Additional Details (Optional)
              </label>
              <textarea
                rows="2"
                placeholder="Describe what occurred or attach receipt reference..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 outline-none transition"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-neutral-900 hover:bg-black rounded-lg shadow-sm transition active:scale-[0.98]"
              >
                Submit Dispute
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
