import React from 'react';

/**
 * TopographicOverlay
 * Renders subtle geological survey contour lines inside cards or headers.
 * Inspired by Together Design's brand identity for Spade ("digs beneath the surface").
 */
export default function TopographicOverlay({ className = "opacity-20", variant = "curves" }) {
  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}>
      <svg
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 800 400"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="overlayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A3E635" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#84CC16" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#4D7C0F" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {variant === "stratum" ? (
          <g fill="none" stroke="url(#overlayGrad)" strokeWidth="1.2">
            <path d="M-50,60 Q200,120 450,40 T850,80" />
            <path d="M-50,120 Q220,180 470,100 T850,140" />
            <path d="M-50,180 Q240,240 490,160 T850,200" />
            <path d="M-50,240 Q260,300 510,220 T850,260" />
            <path d="M-50,300 Q280,360 530,280 T850,320" />
          </g>
        ) : (
          <g fill="none" stroke="url(#overlayGrad)" strokeWidth="1">
            <ellipse cx="650" cy="200" rx="300" ry="140" strokeDasharray="6 3" />
            <ellipse cx="650" cy="200" rx="240" ry="100" />
            <ellipse cx="650" cy="200" rx="180" ry="70" />
            <ellipse cx="650" cy="200" rx="120" ry="45" strokeDasharray="4 2" />
            <ellipse cx="650" cy="200" rx="60" ry="25" />

            <path d="M0,80 Q200,160 400,90 T800,130" />
            <path d="M0,140 Q200,220 400,150 T800,190" strokeDasharray="8 4" />
          </g>
        )}
      </svg>
    </div>
  );
}
