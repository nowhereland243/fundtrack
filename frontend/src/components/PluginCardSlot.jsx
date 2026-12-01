import React from 'react';
import { Puzzle } from 'lucide-react';
import { ScopeBadge } from './ScopeBadge';

export function PluginCardSlot({ pluginRuns = [], pluginOptions = {}, onTogglePluginOption }) {
  if (!Array.isArray(pluginRuns) || pluginRuns.length === 0) return null;

  return (
    <div className="space-y-4">
      {pluginRuns.map(({ manifest, result }) => (
        <div
          key={manifest.id}
          className="rounded-[28px] border border-lime-400/25 bg-[#0D1B10]/85 backdrop-blur-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Puzzle className="w-4 h-4 text-lime-400" />
                <h3 className="text-base font-bold text-white">{manifest.name}</h3>
                <ScopeBadge scope="FILTERED PERIOD" />
              </div>
              <p className="text-xs text-emerald-200/70 mt-1">{result?.headline || manifest.description}</p>
            </div>
            <div className="flex items-center gap-2">
              {manifest.id === 'travel-footprint' && onTogglePluginOption && (
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-emerald-100 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(pluginOptions?.['travel-footprint']?.excludeAirAndHotels)}
                    onChange={(e) =>
                      onTogglePluginOption('travel-footprint', 'excludeAirAndHotels', e.target.checked)
                    }
                    className="w-3 h-3 accent-lime-400 cursor-pointer"
                  />
                  <span>Excl. Flights &amp; Hotels</span>
                </label>
              )}
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-emerald-300">
                Plugin v{manifest.version}
              </span>
            </div>
          </div>

          {Array.isArray(result?.metrics) && result.metrics.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {result.metrics.map((m) => (
                <div key={m.label} className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/60">
                    {m.label}
                  </div>
                  <div className="text-lg font-bold text-white mt-1 font-mono">{m.value}</div>
                </div>
              ))}
            </div>
          )}

          {Array.isArray(result?.topMerchants) && result.topMerchants.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {result.topMerchants.map((item) => (
                <span
                  key={item.name}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-emerald-100 font-mono"
                >
                  <span>{item.name}</span>
                  <span className="text-lime-400">${Math.round(item.amount).toLocaleString('en-US')}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
