import React from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionBanner } from './ScopeBadge';

export function MonthPaceCard({ pace }) {
  if (!pace) return null;

  const series = pace.dailyCumulativeSeries || [];
  const absDelta = Math.abs(Math.round(pace.aheadOrBehindAmount || 0));
  const isAhead = (pace.aheadOrBehindAmount || 0) >= 0;
  const leftToPlay = Math.round(pace.leftToPlayWith || 0);

  // SVG dimensions for responsive cumulative burn-down chart (legible on 390px mobile)
  const W = 680;
  const H = 185;
  const PAD_L = 52;
  const PAD_R = 20;
  const PAD_T = 22;
  const PAD_B = 30;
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

  // Prevent callout pill & Today tick from colliding with axis endpoints
  const pillW = 148;
  const pillX = lastX > W - 180 ? Math.max(PAD_L, lastX - pillW - 10) : lastX + 10;
  const pillY = Math.max(6, Math.min(PAD_T + plotH - 28, lastY - 12));
  const showMidTick =
    lastActual &&
    Math.abs(lastX - (W - PAD_R)) >= 70 &&
    Math.abs(lastX - PAD_L) >= 70;

  const accentStroke = isAhead ? '#38BDF8' : '#E5B869';

  return (
    <Card showContour={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[17px] font-bold text-white tracking-tight">
            Month Pace ({pace.month})
          </h3>
          <p className="text-xs text-emerald-200/75 font-mono mt-0.5 tabular-nums">
            {isAhead
              ? `You're cruising · $${absDelta.toLocaleString()} ahead of your usual pace · $${leftToPlay.toLocaleString()} left to play with`
              : `Running $${absDelta.toLocaleString()} above usual pace · $${leftToPlay.toLocaleString()} left in flex baseline`}
          </p>
        </div>
        <ScopeBadge scope="ADAPTIVE" label="ADAPTIVE · LATEST MONTH" />
      </div>

      <IntentionBanner text="Rent and bills are already set aside. Stay near or under the dotted line and you’re golden." />

      {/* Cumulative Burn-Down SVG Chart */}
      <div className="mt-4 w-full overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 overflow-visible">
          <defs>
            <linearGradient id="monthPaceArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentStroke} stopOpacity="0.22" />
              <stop offset="100%" stopColor={accentStroke} stopOpacity="0.01" />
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
                fill="rgba(167, 243, 208, 0.6)"
                fontSize="12"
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
              stroke="rgba(226, 232, 240, 0.42)"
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
              stroke={accentStroke}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Today Dot + Non-Colliding Callout Pill */}
          {lastActual && (
            <g>
              <line
                x1={lastX}
                y1={lastY}
                x2={lastX}
                y2={PAD_T + plotH}
                stroke="rgba(56, 189, 248, 0.3)"
                strokeDasharray="2 3"
              />
              <circle
                cx={lastX}
                cy={lastY}
                r="5"
                fill={accentStroke}
                style={{ stroke: 'var(--ft-card, #0D1A10)' }}
                strokeWidth="2"
              />
              <g transform={`translate(${pillX}, ${pillY})`}>
                <rect
                  x="0"
                  y="0"
                  width={pillW}
                  height="24"
                  rx="6"
                  style={{ fill: 'var(--ft-card, #0D1A10)' }}
                  stroke="rgba(255,255,255,0.18)"
                />
                <text
                  x={pillW / 2}
                  y="16"
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="11.5"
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
            fill="rgba(167, 243, 208, 0.6)"
            fontSize="12"
            fontFamily="monospace"
          >
            {startLabel}
          </text>
          {showMidTick && (
            <text
              x={lastX}
              y={H - 6}
              textAnchor="middle"
              fill={accentStroke}
              fontSize="12"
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
            fill="rgba(167, 243, 208, 0.6)"
            fontSize="12"
            fontFamily="monospace"
          >
            {endLabel}
          </text>
        </svg>
      </div>
    </Card>
  );
}
