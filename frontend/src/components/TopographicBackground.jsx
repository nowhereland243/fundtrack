import React from 'react';

/**
 * TopographicBackground
 * Faithful re-creation of Together's brand design for Spade.
 * Renders smooth geological survey contour curves across deep forest green.
 */
export default function TopographicBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#0A160C]">
      {/* Radial soft emerald & lime ambient glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-emerald-950/40 blur-3xl" />
      <div className="absolute top-1/3 -right-40 w-[32rem] h-[32rem] rounded-full bg-lime-950/25 blur-3xl" />
      <div className="absolute -bottom-40 left-1/3 w-[36rem] h-[36rem] rounded-full bg-emerald-900/30 blur-3xl" />

      {/* SVG Topographic Contour Lines */}
      <svg
        className="w-full h-full opacity-40 mix-blend-screen"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1600 1200"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="topoGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4d7c0f" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#84cc16" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#365314" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="topoGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#65a30d" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#14532d" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Contour elevation isolines */}
        <g fill="none" stroke="url(#topoGrad1)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="6 3">
          <path d="M-100,200 C300,100 600,450 1100,320 C1400,240 1650,400 1800,350" />
          <path d="M-100,280 C320,180 620,520 1120,400 C1420,320 1670,480 1800,430" />
          <path d="M-100,360 C340,260 640,590 1140,480 C1440,400 1690,560 1800,510" />
          <path d="M-100,440 C360,340 660,660 1160,560 C1460,480 1710,640 1800,590" />
          <path d="M-100,520 C380,420 680,730 1180,640 C1480,560 1730,720 1800,670" />
        </g>

        <g fill="none" stroke="url(#topoGrad2)" strokeWidth="1.5" strokeLinecap="round">
          {/* Deep concentric geological loops */}
          <path d="M 1200 850 C 1350 750, 1500 820, 1550 960 C 1600 1100, 1420 1200, 1250 1150 C 1080 1100, 1050 950, 1200 850 Z" />
          <path d="M 1160 810 C 1370 700, 1550 780, 1610 980 C 1670 1180, 1420 1280, 1210 1220 C 1000 1160, 950 920, 1160 810 Z" />
          <path d="M 1120 770 C 1390 650, 1600 740, 1670 1000 C 1740 1260, 1420 1360, 1170 1290 C 920 1220, 850 890, 1120 770 Z" />

          {/* Top-left elevation basin */}
          <path d="M 250 150 C 400 80, 520 200, 480 340 C 440 480, 260 520, 150 420 C 40 320, 100 220, 250 150 Z" />
          <path d="M 230 100 C 440 20, 580 160, 530 380 C 480 600, 230 600, 100 480 C -30 360, 20 180, 230 100 Z" />
        </g>

        {/* Subtle grid ticks reminiscent of geological charts */}
        <g stroke="#84cc16" strokeWidth="0.5" opacity="0.3">
          <line x1="200" y1="100" x2="200" y2="120" />
          <line x1="400" y1="100" x2="400" y2="120" />
          <line x1="600" y1="100" x2="600" y2="120" />
          <line x1="800" y1="100" x2="800" y2="120" />
          <line x1="1000" y1="100" x2="1000" y2="120" />
          <line x1="1200" y1="100" x2="1200" y2="120" />
          <line x1="1400" y1="100" x2="1400" y2="120" />
        </g>
      </svg>
    </div>
  );
}
