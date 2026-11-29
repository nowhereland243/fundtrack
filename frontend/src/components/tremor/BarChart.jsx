import React, { useState } from 'react';
import { twMerge } from 'tailwind-merge';

export function BarChart({
  data = [],
  categories = ['val1'],
  index = 'month',
  colors = ['#A3E635', '#10B981', '#E5B869', '#E07A5F'],
  categoryLabels = {},
  valueFormatter = (val) => '$' + Number(val).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  className,
  height = 240,
  stacked = true,
  onSelectPoint = null,
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) return <div className="text-emerald-200/50 text-sm py-12 text-center font-mono">No data available</div>;

  // Compute maximum stack value
  let maxVal = 0;
  data.forEach((d) => {
    if (stacked) {
      const sum = categories.reduce((acc, cat) => acc + (Number(d[cat]) || 0), 0);
      if (sum > maxVal) maxVal = sum;
    } else {
      categories.forEach((cat) => {
        const val = Number(d[cat]) || 0;
        if (val > maxVal) maxVal = val;
      });
    }
  });
  maxVal = maxVal * 1.15 || 500;

  const width = 800;
  const padding = { top: 20, right: 20, bottom: 35, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const yTicks = [0, maxVal * 0.33, maxVal * 0.66, maxVal];

  const getX = (i) => padding.left + (i / (data.length || 1)) * chartWidth;
  const barWidth = Math.max((chartWidth / (data.length || 1)) * 0.65, 8);
  const getY = (val) => padding.top + chartHeight - (val / maxVal) * chartHeight;
  const getH = (val) => (val / maxVal) * chartHeight;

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
            if (data.length > 12 && i % 2 !== 0 && i !== data.length - 1) return null;
            return (
              <text
                key={`xtick-${i}`}
                x={getX(i) + barWidth / 2}
                y={padding.top + chartHeight + 20}
                fill="rgba(167, 243, 208, 0.6)"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
              >
                {String(d[index]).replace('20', '')}
              </text>
            );
          })}

          {/* Bars */}
          {data.map((d, i) => {
            const x = getX(i);
            const isHovered = hoveredIndex === i;

            if (stacked) {
              let currentBottom = padding.top + chartHeight;
              return (
                <g
                  key={`bar-group-${i}`}
                  className="cursor-pointer transition-opacity"
                  opacity={hoveredIndex !== null && !isHovered ? 0.45 : 1}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => onSelectPoint && onSelectPoint(d, i)}
                >
                  {categories.map((cat, cIdx) => {
                    const val = Number(d[cat]) || 0;
                    const h = getH(val);
                    const y = currentBottom - h;
                    currentBottom = y;
                    const isTop = cIdx === categories.length - 1;

                    return (
                      <rect
                        key={`bar-${i}-${cat}`}
                        x={x}
                        y={y}
                        width={barWidth}
                        height={Math.max(h, 0)}
                        fill={colors[cIdx % colors.length]}
                        rx={isTop ? 4 : 0}
                      />
                    );
                  })}
                </g>
              );
            }

            // Non-stacked
            const subBarWidth = barWidth / categories.length;
            return (
              <g
                key={`bar-group-${i}`}
                className="cursor-pointer transition-opacity"
                opacity={hoveredIndex !== null && !isHovered ? 0.45 : 1}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onSelectPoint && onSelectPoint(d, i)}
              >
                {categories.map((cat, cIdx) => {
                  const val = Number(d[cat]) || 0;
                  const h = getH(val);
                  const y = getY(val);

                  return (
                    <rect
                      key={`bar-${i}-${cat}`}
                      x={x + cIdx * subBarWidth}
                      y={y}
                      width={subBarWidth * 0.9}
                      height={Math.max(h, 0)}
                      fill={colors[cIdx % colors.length]}
                      rx={3}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Box */}
        {hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < data.length && (
          <div
            className="absolute top-2 pointer-events-none transform -translate-x-1/2 bg-[#0B180E]/95 border border-white/20 shadow-2xl rounded-xl p-3 text-xs z-30 min-w-[140px] backdrop-blur-xl"
            style={{
              left: `${((getX(hoveredIndex) + barWidth / 2) / width) * 100}%`,
            }}
          >
            <div className="font-bold text-white border-b border-white/10 pb-1 mb-1.5 font-mono flex items-center justify-between">
              <span>{data[hoveredIndex][index]}</span>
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
                  {valueFormatter(Number(data[hoveredIndex][cat]) || 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
