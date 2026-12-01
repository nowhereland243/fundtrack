import React, { useState, useMemo } from 'react';
import {
  X,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Play,
  Copy,
  Check,
} from 'lucide-react';
import { useModalBackClose } from '../utils/useModalBackClose';
import { parseFundTrackFencedBlocks, verifyFundTrackClaims } from '../data/alertsEngine';

const SAMPLE_SNIPPET = `\`\`\`fundtrack-claims
[
  { "metric": "subscription_count", "value": 12 }
]
\`\`\`

\`\`\`fundtrack-patch
[
  { "op": "watch_next_bill", "merchant": "Equinox", "action": "monitor", "expected_amount": 260 }
]
\`\`\``;

export function AiInboxModal({
  isOpen,
  onClose,
  analyticsData,
  onApplyPatchOperations,
}) {
  const [rawText, setRawText] = useState('');
  const [applyStatus, setApplyStatus] = useState(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useModalBackClose(isOpen, onClose);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return { patches: [], claims: [], errors: [] };
    return parseFundTrackFencedBlocks(rawText);
  }, [rawText]);

  const claimVerification = useMemo(() => {
    if (!parsed.claims.length) return null;
    return verifyFundTrackClaims(parsed.claims, analyticsData);
  }, [parsed.claims, analyticsData]);

  if (!isOpen) return null;

  const handleCopyPromptHint = async () => {
    const prompt =
      'When suggesting FundTrack changes or quoting totals, include ```fundtrack-claims``` JSON for numeric checks and ```fundtrack-patch``` JSON for actions (reclassify, tag_life_moment, watch_next_bill, dismiss_alert).';
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleApply = async () => {
    if (!parsed.patches.length || !onApplyPatchOperations) return;
    try {
      const res = await onApplyPatchOperations(parsed.patches);
      setApplyStatus({
        ok: true,
        message: `Applied ${res?.appliedCount ?? parsed.patches.length} patch operation(s).`,
      });
    } catch (err) {
      setApplyStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to apply patch operations.',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-2 sm:p-4">
      <div className="relative w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-[28px] border border-white/15 bg-[#0B180E]/98 shadow-2xl overflow-hidden">
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-white/10 bg-[#0B180E]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-100 cursor-pointer flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-lime-400" />
              <span>Back</span>
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-lime-400 flex-shrink-0" />
                <span>AI Inbox &amp; Math Referee</span>
              </h2>
              <p className="text-[11px] text-emerald-200/60 truncate">
                Paste Claude or ChatGPT output to verify numbers and apply safe ledger patches
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Inbox"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200 hover:text-white cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-emerald-200/75 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-lime-400" />
              Zero API key required — deterministic verification runs locally.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_SNIPPET)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-emerald-200 cursor-pointer"
              >
                Load Example
              </button>
              <button
                type="button"
                onClick={handleCopyPromptHint}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-lime-300 cursor-pointer"
              >
                {copiedPrompt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPrompt ? 'Copied' : 'Copy AI Format Rule'}</span>
              </button>
            </div>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setApplyStatus(null);
            }}
            rows={7}
            placeholder="Paste a response containing ```fundtrack-claims``` or ```fundtrack-patch``` blocks..."
            className="w-full rounded-2xl border border-white/15 bg-black/35 p-3.5 text-xs font-mono text-emerald-50 placeholder:text-emerald-200/35 focus:outline-none focus:border-lime-400/50"
          />

          {parsed.errors.length > 0 && (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
              {parsed.errors.map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
            </div>
          )}

          {claimVerification && (
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Math Referee Verification</span>
                <span className="text-[11px] font-mono text-emerald-200/75">
                  {claimVerification.verifiedCount} verified · {claimVerification.mismatchCount} mismatch
                </span>
              </div>
              <div className="space-y-1.5">
                {claimVerification.results.map((r) => (
                  <div
                    key={r.index}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {r.status === 'verified' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-lime-400" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      <span className="font-mono text-white">
                        {r.metric}
                        {r.category ? ` (${r.category})` : ''}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-emerald-200/80">
                      Claimed: {r.claimed} · Actual: {r.actual ?? 'n/a'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {parsed.patches.length > 0 && (
            <div className="rounded-2xl border border-lime-400/25 bg-[#122416]/70 p-4 space-y-2">
              <div className="text-xs font-semibold text-white">
                Pending Patch Operations ({parsed.patches.length})
              </div>
              <div className="space-y-1.5">
                {parsed.patches.map((op, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-[11px] font-mono text-emerald-100"
                  >
                    {JSON.stringify(op)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {applyStatus && (
            <div
              className={`rounded-2xl border px-4 py-3 text-xs ${
                applyStatus.ok
                  ? 'border-lime-400/35 bg-lime-400/10 text-lime-200'
                  : 'border-amber-400/35 bg-amber-500/10 text-amber-200'
              }`}
            >
              {applyStatus.message}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="flex-shrink-0 flex items-center justify-end gap-2 px-4 py-3 sm:px-6 sm:py-4 border-t border-white/10 bg-black/25">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-100 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={parsed.patches.length === 0}
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-neutral-950 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Apply {parsed.patches.length || ''} Patch{parsed.patches.length === 1 ? '' : 'es'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
