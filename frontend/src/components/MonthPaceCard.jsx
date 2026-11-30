import React from 'react';
import { Card } from './tremor/Card';

export function MonthPaceCard({ pace }) {
  if (!pace) return null;

  const series = pace.dailyCumulativeSeries || [];
  const absDelta = Math.abs(Math.round(pace.aheadOrBehindAmount || 0));
  const isAhead = (pace.aheadOrBehindAmount || 0) >= 0;
  const leftToPlay = Math.round(pace.leftToPlayWith || 0);

  // SVG dimensions for responsive cumulative burn-down chart
  const W = 820;
  const H = 175;
  const PAD_L = 48;
  const PAD_R = 24;
  const PAD_T = 22;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const maxVal = Math.max(
    pace.flexBaseline || 0,
    pace.flexSpent || 0,
    100
  ) * 1.12;

  const xForIdx = (idx) => {
    if (series.length <= 1) return PAD_L;
    return PAD_L + (idx / (series.length - 1)) * plotW;
  };
  const yForVal = (val) => PAD_T + plotH - (Math.min(maxVal, Math.max(0, val)) / maxVal) * plotH;

  const baselinePath = series
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForIdx(i).toFixed(1)} ${yForVal(pt.baselineCumulative).toFixed(1)}`)
    .join(' ');

  const actualPoints = series
    .map((pt, idx) => ({ ...pt, idx }))
    .filter((pt) => pt.actualCumulative !== null && pt.actualCumulative !== undefined);

  const actualPath = actualPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForIdx(pt.idx).toFixed(1)} ${yForVal(pt.actualCumulative).toFixed(1)}`)
    .join(' ');

  const lastActual = actualPoints[actualPoints.length - 1] || null;
  const lastX = lastActual ? xForIdx(lastActual.idx) : PAD_L;
  const lastY = lastActual ? yForVal(lastActual.actualCumulative) : yForVal(0);

  const areaPath =
    actualPoints.length > 0
      ? `${actualPath} L ${lastX.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${xForIdx(actualPoints[0].idx).toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`
      : '';

  const yMid = Math.round(maxVal / 2);
  const yTop = Math.round(maxVal);

  const fmtCompact = (n) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`);
  const startLabel = series[0]?.dateLabel || 'Day 1';
  const endLabel = series[series.length - 1]?.dateLabel || `Day ${pace.daysInMonth}`;

  return (
    <Card showContour={false} className="p-5 sm:p-6 border border-emerald-400/30 border-dashed">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">
            Month Pace ({pace.month})
          </h3>
          <p className="text-xs text-emerald-200/75 font-mono mt-0.5">
            {isAhead
              ? `You're cruising · $${absDelta.toLocaleString()} ahead of your usual pace · $${leftToPlay.toLocaleString()} left to play with`
              : `Running $${absDelta.toLocaleString()} above usual pace · $${leftToPlay.toLocaleString()} left in flex baseline`}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
          ADAPTIVE · WORKS NOW
        </span>
      </div>

      {/* INTENTION Callout */}
      <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-emerald-100/80 leading-relaxed flex items-start gap-2">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime-400 flex-shrink-0 mt-0.5">
          INTENTION
        </span>
        <span>
          How to read this: Rent and bills are already set aside. Stay near or under the dotted line and you&apos;re golden.
        </span>
      </div>

      {/* Cumulative Burn-Down SVG Chart */}
      <div className="mt-4 w-full overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 overflow-visible">
          <defs>
            <linearGradient id="monthPaceArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {[
            { val: yTop, label: fmtCompact(yTop), y: yForVal(yTop) },
            { val: yMid, label: fmtCompact(yMid), y: yForVal(yMid) },
            { val: 0, label: '$0', y: yForVal(0) },
          ].map((tick) => (
            <g key={tick.label}>
              <line
                x1={PAD_L}
                y1={tick.y}
                x2={W - PAD_R}
                y2={tick.y}
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="1"
              />
              <text
                x={PAD_L - 10}
                y={tick.y + 4}
                textAnchor="end"
                fill="rgba(167, 243, 208, 0.55)"
                fontSize="10"
                fontFamily="monospace"
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Dotted Usual Pace Baseline */}
          {baselinePath && (
            <path
              d={baselinePath}
              fill="none"
              stroke="rgba(226, 232, 240, 0.45)"
              strokeWidth="1.75"
              strokeDasharray="4 4"
            />
          )}

          {/* Actual Cumulative Fill & Line */}
          {areaPath && <path d={areaPath} fill="url(#monthPaceArea)" />}
          {actualPath && (
            <path
              d={actualPath}
              fill="none"
              stroke={isAhead ? '#38BDF8' : '#E5B869'}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Today Dot + Callout Pill */}
          {lastActual && (
            <g>
              <line
                x1={lastX}
                y1={lastY}
                x2={lastX}
                y2={PAD_T + plotH}
                stroke="rgba(56, 189, 248, 0.35)"
                strokeDasharray="2 3"
              />
              <circle
                cx={lastX}
                cy={lastY}
                r="5"
                fill={isAhead ? '#38BDF8' : '#E5B869'}
                stroke="#0D1A10"
                strokeWidth="2"
              />
              <g transform={`translate(${Math.min(W - 145, lastX + 10)}, ${Math.max(6, lastY - 14)})`}>
                <rect
                  x="0"
                  y="0"
                  width="126"
                  height="24"
                  rx="6"
                  fill="#0D1A10"
                  stroke="rgba(255,255,255,0.18)"
                />
                <text
                  x="63"
                  y="15.5"
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {`Day ${pace.dayOfMonth} · $${Math.round(pace.flexSpent).toLocaleString()}`}
                </text>
              </g>
            </g>
          )}

          {/* X-Axis Labels */}
          <text
            x={PAD_L}
            y={H - 6}
            textAnchor="start"
            fill="rgba(167, 243, 208, 0.55)"
            fontSize="10"
            fontFamily="monospace"
          >
            {startLabel}
          </text>
          {lastActual && (
            <text
              x={lastX}
              y={H - 6}
              textAnchor="middle"
              fill="#38BDF8"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              {pace.isCompletedMonth ? `Day ${pace.dayOfMonth}` : 'Today'}
            </text>
          )}
          <text
            x={W - PAD_R}
            y={H - 6}
            textAnchor="end"
            fill="rgba(167, 243, 208, 0.55)"
            fontSize="10"
            fontFamily="monospace"
          >
            {endLabel}
          </text>
        </svg>
      </div>
    </Card>
  );
}
