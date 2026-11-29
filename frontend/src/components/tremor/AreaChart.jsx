import React, { useState } from 'react';
import { twMerge } from 'tailwind-merge';

export function AreaChart({
  data = [],
  categories = ['total'],
  index = 'month',
  colors = ['#A3E635', '#10B981', '#E5B869', '#E07A5F', '#BEF264'],
  categoryLabels = { total: 'Total Spend' },
  valueFormatter = (val) => '$' + Number(val).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  className,
  height = 240,
  onSelectPoint = null,
  selectedIndex = null,
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) return <div className="text-emerald-200/50 text-sm py-12 text-center font-mono">No monthly data available</div>;

  let maxVal = 0;
  data.forEach((d) => {
    categories.forEach((cat) => {
      const val = Number(d[cat]) || 0;
      if (val > maxVal) maxVal = val;
    });
  });
  maxVal = maxVal * 1.15 || 1000;

  const width = 800;
  const padding = { top: 20, right: 20, bottom: 35, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const yTicks = [0, maxVal * 0.33, maxVal * 0.66, maxVal];

  const getX = (i) => padding.left + (i / (data.length - 1 || 1)) * chartWidth;
  const getY = (val) => padding.top + chartHeight - (val / maxVal) * chartHeight;

  const activeIdx = hoveredIndex !== null ? hoveredIndex : selectedIndex;

  return (
    <div className={twMerge('w-full relative flex flex-col', className)}>
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-end gap-4 mb-2 text-xs font-mono">
        {categories.map((cat, idx) => (
          <div key={cat} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: colors[idx % colors.length] }}
            />
            <span className="text-emerald-100/80 font-medium">{categoryLabels[cat] || cat}</span>
          </div>
        ))}
      </div>

      {/* SVG Chart */}
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            {categories.map((cat, idx) => {
              const gradId = `areaGrad-${cat}-${idx}`;
              const baseColor = colors[idx % colors.length];
              return (
                <linearGradient key={gradId} id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={baseColor} stopOpacity="0.45" />
                  <stop offset="95%" stopColor={baseColor} stopOpacity="0.0" />
                </linearGradient>
              );
            })}
          </defs>

          {/* Topographic Horizontal Grid Lines */}
          {yTicks.map((tick, i) => (
            <g key={`ytick-${i}`}>
              <line
                x1={padding.left}
                y1={getY(tick)}
                x2={padding.left + chartWidth}
                y2={getY(tick)}
                stroke="rgba(255, 255, 255, 0.08)"
                strokeDasharray="4 4"
              />
              <text
                x={padding.left - 12}
                y={getY(tick) + 4}
                fill="rgba(167, 243, 208, 0.5)"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="end"
              >
                ${Math.round(tick).toLocaleString()}
              </text>
            </g>
          ))}

          {/* X Axis Labels */}
          {data.map((d, i) => {
            const isSingle = data.length === 1;
            if (!isSingle) {
              if (data.length > 25 && i % 5 !== 0 && i !== data.length - 1) return null;
              if (data.length > 12 && data.length <= 25 && i % 2 !== 0 && i !== data.length - 1) return null;
            }
            const posX = isSingle ? padding.left + chartWidth / 2 : getX(i);
            const rawLabel = String(d[index] || '');
            const displayLabel = rawLabel.startsWith('20') ? rawLabel.replace('20', '') : rawLabel;

            return (
              <text
                key={`xtick-${i}`}
                x={posX}
                y={padding.top + chartHeight + 20}
                fill="rgba(167, 243, 208, 0.6)"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
              >
                {displayLabel}
              </text>
            );
          })}

          {/* Areas and Paths */}
          {categories.map((cat, idx) => {
            const baseColor = colors[idx % colors.length];
            const gradId = `areaGrad-${cat}-${idx}`;
            const isSingle = data.length === 1;

            let linePath = '';
            let areaPath = '';

            if (isSingle) {
              const yVal = getY(Number(data[0][cat]) || 0);
              linePath = `M ${padding.left},${yVal} L ${padding.left + chartWidth},${yVal}`;
              areaPath = `M ${padding.left},${yVal} L ${padding.left + chartWidth},${yVal} L ${padding.left + chartWidth},${padding.top + chartHeight} L ${padding.left},${padding.top + chartHeight} Z`;
            } else {
              const points = data.map((d, i) => `${getX(i)},${getY(Number(d[cat]) || 0)}`);
              linePath = `M ${points.join(' L ')}`;
              areaPath = `${linePath} L ${getX(data.length - 1)},${padding.top + chartHeight} L ${getX(0)},${padding.top + chartHeight} Z`;
            }

            const singleY = isSingle ? getY(Number(data[0][cat]) || 0) : 0;

            return (
              <g key={`series-${cat}`}>
                <path d={areaPath} fill={`url(#${gradId})`} />
                <path d={linePath} fill="none" stroke={baseColor} strokeWidth="2.5" strokeLinecap="round" />
                {isSingle && (
                  <g>
                    <circle
                      cx={padding.left + chartWidth / 2}
                      cy={singleY}
                      r="5.5"
                      fill="#0B180E"
                      stroke={baseColor}
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={padding.left + chartWidth / 2}
                      cy={singleY}
                      r="12"
                      fill="none"
                      stroke={baseColor}
                      strokeWidth="1"
                      strokeOpacity="0.4"
                      strokeDasharray="2 2"
                    />
                  </g>
                )}
              </g>
            );
          })}

          {/* Active scrubber line and dots */}
          {activeIdx !== null && activeIdx >= 0 && activeIdx < data.length && (
            <g>
              <line
                x1={getX(activeIdx)}
                y1={padding.top}
                x2={getX(activeIdx)}
                y2={padding.top + chartHeight}
                stroke="#A3E635"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              {categories.map((cat, idx) => (
                <circle
                  key={`dot-${cat}`}
                  cx={getX(activeIdx)}
                  cy={getY(Number(data[activeIdx][cat]) || 0)}
                  r="5"
                  fill="#0B180E"
                  stroke={colors[idx % colors.length]}
                  strokeWidth="2.5"
                />
              ))}
            </g>
          )}

          {/* Interactive touch/mouse zones */}
          {data.map((_, i) => {
            const step = chartWidth / (data.length - 1 || 1);
            return (
              <rect
                key={`hit-${i}`}
                x={getX(i) - step / 2}
                y={padding.top}
                width={step}
                height={chartHeight}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onSelectPoint && onSelectPoint(data[i], i)}
              />
            );
          })}
        </svg>

        {/* Hover Tooltip Box */}
        {activeIdx !== null && activeIdx >= 0 && activeIdx < data.length && (
          <div
            className="absolute top-2 pointer-events-none transform -translate-x-1/2 bg-[#0B180E]/95 border border-white/20 shadow-2xl rounded-xl p-3 text-xs z-30 min-w-[140px] backdrop-blur-xl"
            style={{
              left: `${(getX(activeIdx) / width) * 100}%`,
            }}
          >
            <div className="font-bold text-white border-b border-white/10 pb-1 mb-1.5 font-mono flex items-center justify-between">
              <span>{data[activeIdx][index]}</span>
              <span className="text-[10px] text-lime-400 font-mono">Stratum</span>
            </div>
            {categories.map((cat, idx) => (
              <div key={cat} className="flex items-center justify-between gap-3 text-emerald-100 py-0.5 font-mono">
                <span className="flex items-center gap-1.5 text-emerald-300/70">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: colors[idx % colors.length] }}
                  />
                  {categoryLabels[cat] || cat}
                </span>
                <span className="font-bold text-white">
                  {valueFormatter(Number(data[activeIdx][cat]) || 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
