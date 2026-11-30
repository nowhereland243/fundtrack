import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { TrendingUp, Layers } from 'lucide-react';

export function PriceHikesAndOverlapsCard({ analysis, compact = false }) {
  const hikes = analysis?.hikes || [];
  const overlaps = analysis?.overlaps || [];

  if (compact) {
    return (
      <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Quiet Price Hikes &amp; Overlaps
              </h3>
              <p className="text-xs text-emerald-200/70 mt-0.5">
                Autopay increases &gt;5% flagged automatically
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              WORKS NOW
            </span>
          </div>

          {/* INTENTION Callout */}
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5">
              INTENTION
            </span>
            <span>
              How to read this: Tiny $4–$6 hikes hide in autopay. Check these and overlapping apps to see if you still use them.
            </span>
          </div>

          <div className="mt-4 space-y-2">
            {hikes.slice(0, 3).map((h) => (
              <div
                key={h.payee}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-emerald-100 font-medium truncate">
                  {h.payee} (${h.oldAmount.toFixed(0)} &rarr; ${h.newAmount.toFixed(0)}/mo)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#E5B869]/15 text-[#E5B869] border border-[#E5B869]/30 flex-shrink-0">
                  +${h.delta.toFixed(0)}/mo (+{h.deltaPct}%)
                </span>
              </div>
            ))}

            {overlaps.slice(0, 2).map((ov) => (
              <div
                key={ov.cluster}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-emerald-100 font-medium truncate">
                  Overlap: {ov.services.length} {ov.cluster} Tools
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#E5B869]/15 text-[#E5B869] border border-[#E5B869]/30 flex-shrink-0">
                  ${ov.monthlyTotal.toFixed(0)}/mo (${ov.annualTotal.toFixed(0)}/yr)
                </span>
              </div>
            ))}

            {hikes.length === 0 && overlaps.length === 0 && (
              <p className="text-xs text-emerald-200/70 py-2">
                No silent price hikes (&gt;5%) or overlapping subscription clusters detected right now.
              </p>
            )}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      <Card showContour={false} className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white">Quiet Price Hikes</h3>
          </div>
          <ScopeBadge scope="ADAPTIVE" />
        </div>

        {hikes.length === 0 ? (
          <p className="text-xs text-emerald-200/70 mt-4">
            No silent subscription price increases detected across your active history.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {hikes.slice(0, 5).map((h) => (
              <div key={h.payee} className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{h.payee}</div>
                  <div className="text-[11px] font-mono text-emerald-200/65 mt-0.5">
                    ${h.oldAmount.toFixed(2)} ({h.firstMonth}) &rarr; ${h.newAmount.toFixed(2)} ({h.latestMonth})
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-mono font-bold text-amber-300">+{h.deltaPct}%</div>
                  <div className="text-[10px] font-mono text-emerald-200/60">+${h.annualImpact}/yr</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <IntentionCue text="Compares each recurring bill's earliest charge to its latest charge so quiet $2–$5/mo creep never slips by." />
      </Card>

      <Card showContour={false} className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">Dynamic Overlaps</h3>
          </div>
          <ScopeBadge scope="ADAPTIVE" />
        </div>

        {overlaps.length === 0 ? (
          <p className="text-xs text-emerald-200/70 mt-4">
            No overlapping subscription categories detected right now.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {overlaps.map((ov) => (
              <div key={ov.cluster} className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{ov.cluster}</span>
                  <span className="text-xs font-mono font-bold text-sky-300">
                    ${ov.monthlyTotal.toFixed(0)}/mo (${ov.annualTotal.toFixed(0)}/yr)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ov.services.map((s) => (
                    <span
                      key={s.payee}
                      className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-emerald-100"
                    >
                      {s.payee} (${s.avgAmount.toFixed(0)})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <IntentionCue text="Groups active subscriptions by job (Video, AI, Cloud, Wellness) so you can spot duplicates you might rotate or trim." />
      </Card>
    </div>
  );
}
