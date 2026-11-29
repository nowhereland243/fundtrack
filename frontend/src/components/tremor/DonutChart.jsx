import React, { useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { ChevronDown, ArrowUpRight } from 'lucide-react';

const ICE_EMERALD_SPECTRUM = [
  '#A3E635', // Electric Lime
  '#4ADE80', // Spring Mint
  '#2DD4BF', // Teal Glaze
  '#38BDF8', // Sky Cyan
  '#818CF8', // Periwinkle Ice
  '#E2E8F0', // Platinum Mist
];

/**
 * Concept A · Ultra-Slim Ice Emerald Ring (6px)
 *
 * Whisper-thin 6px stroke, monochromatic cold-spectrum degradation,
 * 2px precision micro-gaps, soft ambient under-glow ("glowing a bit but not too much"),
 * and generous center breathing room.
 */
export function DonutChart({
  data = [],
  category = 'amount',
  index = 'name',
  valueFormatter = (val) => '$' + Number(val).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  colors = ICE_EMERALD_SPECTRUM,
  className,
  centerLabel = 'Total',
  driversByCategory = {},
  onInspectCategory = null,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="text-emerald-200/50 text-sm py-8 text-center font-mono">
        No data available
      </div>
    );
  }

  const total = data.reduce((acc, item) => acc + (Number(item[category]) || 0), 0);

  // Single ultra-slim ring parameters
  const radius = 84;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * radius; // 527.787
  const microGap = 2.5; // 2.5px micro-gap between slices for optical precision

  let cumulativeAngle = 0;

  const slices = data.map((item, idx) => {
    const value = Number(item[category]) || 0;
    const percentage = total > 0 ? value / total : 0;
    const sliceLength = percentage * circumference;
    // Length minus microGap ensures a clean slit between segments
    const dashLength = Math.max(sliceLength - microGap, 1);
    const strokeDasharray = `${dashLength} ${circumference}`;
    const strokeDashoffset = -cumulativeAngle * circumference;
    cumulativeAngle += percentage;
    const color = idx < colors.length ? colors[idx] : 'rgba(255, 255, 255, 0.18)';

    return {
      ...item,
      value,
      percentage: (percentage * 100).toFixed(1),
      strokeDasharray,
      strokeDashoffset,
      color,
      idx,
    };
  });

  const activeIdx = hoveredIdx !== null ? hoveredIdx : selectedIdx;
  const activeSlice = activeIdx !== null ? slices[activeIdx] : null;
  const activeSliceName = activeSlice ? (activeSlice[index] || activeSlice.name) : null;
  const activeTopMerchant = activeSliceName ? driversByCategory[activeSliceName]?.merchants?.[0] : null;

  return (
    <div className={twMerge('flex flex-col lg:flex-row items-center justify-center gap-7 py-2', className)}>
      {/* SVG Ultra-Slim Ring (220px x 220px with spacious 6px hairline) */}
      <div className="relative w-52 h-52 flex-shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 200 200" className="w-full h-full transform -rotate-90">
          <defs>
            {slices.map((s) => (
              <filter
                key={`glow-${s.idx}`}
                id={`ice-glow-${s.idx}`}
                x="-30%"
                y="-30%"
                width="160%"
                height="160%"
              >
                <feGaussianBlur stdDeviation={hoveredIdx === s.idx ? 4 : 2} result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            ))}
          </defs>

          {/* Background Glass Track Base (6px subtle recessed channel) */}
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth={strokeWidth}
          />

          {/* Hairline 6px Ice Emerald Slices */}
          {slices.map((slice) => {
            const isHovered = hoveredIdx === slice.idx;
            const isDimmed = hoveredIdx !== null && !isHovered;

            return (
              <circle
                key={slice[index] || slice.name || slice.idx}
                cx="100"
                cy="100"
                r={radius}
                fill="transparent"
                stroke={slice.color}
                strokeWidth={isHovered ? strokeWidth + 2.5 : strokeWidth}
                strokeDasharray={slice.strokeDasharray}
                strokeDashoffset={slice.strokeDashoffset}
                filter={`url(#ice-glow-${slice.idx})`}
                className="transition-all duration-300 cursor-pointer"
                style={{
                  opacity: isDimmed ? 0.35 : 1,
                  transformOrigin: 'center',
                }}
                onMouseEnter={() => setHoveredIdx(slice.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setSelectedIdx((prev) => (prev === slice.idx ? null : slice.idx))}
              />
            );
          })}
        </svg>

        {/* Center Label (Airy, elegant Apple Keynote typography) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none font-mono px-3">
          <span className="text-[10px] text-emerald-200/50 uppercase tracking-widest truncate max-w-[110px]">
            {activeSlice ? activeSliceName : centerLabel}
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5">
            {valueFormatter(activeSlice ? activeSlice.value : total)}
          </span>
          <span
            className="text-[11px] font-semibold mt-0.5 transition-colors"
            style={{ color: activeSlice ? activeSlice.color : '#A3E635' }}
          >
            {activeSlice ? `${activeSlice.percentage}%` : `${slices.length} categories`}
          </span>
          {activeTopMerchant && (
            <span className="text-[9px] text-emerald-100/60 mt-1 truncate max-w-[125px]">
              Top: {activeTopMerchant.name} ({valueFormatter(activeTopMerchant.amount)})
            </span>
          )}
        </div>
      </div>

      {/* Legend list (Tactile, pill-shaped rows with synchronized hover & inline driver drawer) */}
      <div className="flex-1 max-w-md space-y-1.5 w-full">
        {slices.map((slice) => {
          const isHovered = hoveredIdx === slice.idx;
          const isSelected = selectedIdx === slice.idx;
          const isDimmed = activeIdx !== null && activeIdx !== slice.idx;
          const sliceName = slice[index] || slice.name;
          const driver = driversByCategory[sliceName];
          const hasDrivers = driver && driver.merchants && driver.merchants.length > 0;
          const deltaPct = driver?.deltaPct;

          return (
            <div
              key={sliceName}
              className={twMerge(
                'rounded-xl transition-all border overflow-hidden',
                isSelected || isHovered
                  ? 'bg-white/10 border-white/20 shadow-md'
                  : 'bg-white/[0.02] border-white/5 hover:bg-white/5'
              )}
              style={{
                opacity: isDimmed ? 0.45 : 1,
              }}
              onMouseEnter={() => setHoveredIdx(slice.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <button
                type="button"
                onClick={() => hasDrivers && setSelectedIdx((prev) => (prev === slice.idx ? null : slice.idx))}
                className={twMerge(
                  'w-full flex items-center justify-between text-xs py-1.5 px-3 text-left',
                  hasDrivers ? 'cursor-pointer' : 'cursor-default'
                )}
              >
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0 transition-all"
                    style={{
                      backgroundColor: slice.color,
                      boxShadow: isHovered || isSelected ? `0 0 8px ${slice.color}` : 'none',
                      transform: isHovered || isSelected ? 'scale(1.25)' : 'scale(1)',
                    }}
                  />
                  <span className="text-slate-200 truncate font-medium text-[13px]">{sliceName}</span>
                  {typeof deltaPct === 'number' && Math.abs(deltaPct) >= 25 && (
                    <span
                      className={twMerge(
                        'px-1.5 py-0.5 rounded-full font-mono text-[10px] font-semibold flex-shrink-0',
                        deltaPct > 0
                          ? 'bg-amber-400/15 text-amber-300 border border-amber-400/25'
                          : 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/25'
                      )}
                      title={`vs $${driver.baselineAvg}/mo baseline avg`}
                    >
                      {deltaPct > 0 ? `↑ +${deltaPct}%` : `↓ ${deltaPct}%`}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2.5 font-mono flex-shrink-0">
                  <span className="text-emerald-400 font-semibold text-xs min-w-[40px] text-right">{slice.percentage}%</span>
                  <span className="font-bold text-white text-xs min-w-[60px] text-right">{valueFormatter(slice.value)}</span>
                  {hasDrivers && (
                    <ChevronDown
                      className={twMerge(
                        'w-3.5 h-3.5 text-emerald-200/40 transition-transform duration-200',
                        isSelected && 'rotate-180 text-lime-300'
                      )}
                    />
                  )}
                </div>
              </button>

              {isSelected && hasDrivers && (
                <div className="px-3 pb-2.5 pt-1.5 border-t border-white/10 bg-black/20 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono text-emerald-200/60">
                    <span>
                      {driver.baselineAvg > 0
                        ? `Baseline avg: ${valueFormatter(driver.baselineAvg)}/mo`
                        : `${driver.txCount} transactions`}
                    </span>
                    {onInspectCategory && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectCategory(sliceName);
                        }}
                        className="inline-flex items-center gap-1 text-lime-300 hover:text-lime-200 font-semibold transition-colors cursor-pointer"
                      >
                        Inspect all {driver.txCount} txs
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {driver.merchants.map((m) => {
                      const sharePct = slice.value > 0 ? Math.min(100, Math.round((m.amount / slice.value) * 100)) : 0;
                      return (
                        <div key={m.name} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-200 truncate pr-2">
                              {m.name}
                              {m.count > 1 && (
                                <span className="text-emerald-200/45 ml-1 font-mono text-[10px]">×{m.count}</span>
                              )}
                            </span>
                            <span className="font-mono text-white font-semibold flex-shrink-0">
                              {valueFormatter(m.amount)}
                              <span className="text-emerald-200/45 ml-1.5 text-[10px]">({sharePct}%)</span>
                            </span>
                          </div>
                          <div className="h-1 w-full rounded-full bg-white/5 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.max(sharePct, 4)}%`, backgroundColor: slice.color, opacity: 0.8 }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
