import React, { useState } from 'react';
import { MapPin, Navigation, Compass, Layers, Globe } from 'lucide-react';

/**
 * TopographicMap
 * 1:1 replica of the chartreuse/lime vector map from Spade's UI.
 * Dynamically reacts to transaction coordinates, city, and geography:
 * - NYC: Manhattan street grid + diagonal Broadway + Hudson/East river curves.
 * - Kyoto: Historic organic street grid + Kamo River waterway.
 * - Park City: Topographical elevation contour curves + ski ridgelines.
 * - California: Coastal shoreline contours + bay grid.
 * - Features the inverted black triangle pin that shifts with coordinates.
 */
export default function TopographicMap({ transaction }) {
  const [isHovered, setIsHovered] = useState(false);

  const city = transaction?.city || 'New York';
  const region = transaction?.region || 'NY';
  const country = transaction?.country || 'USA';
  const lat = Number(transaction?.lat) || 40.7128;
  const lng = Number(transaction?.lng) || -74.0060;
  const address = transaction?.address || `${city} Commercial District`;
  const merchant = transaction?.merchantName || transaction?.payee || 'Merchant Location';

  // Deterministic seed from coordinates to dynamically shift visual elements
  const seed = Math.abs(Math.round(lat * 1000 + lng * 1000)) % 1000;
  const gridAngle = 15 + (seed % 45); // angle between 15 and 60 degrees

  // Dynamic pin placement based on coordinate micro-offsets (bounded to safe map bounds)
  const pinX = 220 + (((seed * 7) % 60) - 30);
  const pinY = 90 + (((seed * 11) % 40) - 20);

  const isJapan = country === 'JPN' || city.toLowerCase().includes('kyoto') || city.toLowerCase().includes('tokyo');
  const isMountain = city.toLowerCase().includes('park city') || city.toLowerCase().includes('aspen') || city.toLowerCase().includes('ski');
  const isCalifornia = region === 'CA' || city.toLowerCase().includes('san francisco');

  return (
    <div
      className="relative w-full h-44 rounded-2xl overflow-hidden shadow-inner border border-lime-700/30 group cursor-crosshair select-none transition-all"
      style={{ backgroundColor: isMountain ? '#8FB838' : isJapan ? '#89C23C' : '#98CD3E' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Dynamic vector street grid & contours */}
      <svg
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 500 200"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern
            id={`streetGrid_${seed}`}
            width={isMountain ? "50" : "36"}
            height={isMountain ? "50" : "36"}
            patternUnits="userSpaceOnUse"
            patternTransform={`rotate(${gridAngle})`}
          >
            <line x1="0" y1="0" x2="0" y2="50" stroke="rgba(255,255,255,0.38)" strokeWidth="1.2" />
            <line x1="0" y1="0" x2="50" y2="0" stroke="rgba(255,255,255,0.38)" strokeWidth="1.2" />
          </pattern>

          <filter id="pinShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Base street grid */}
        <rect width="100%" height="100%" fill={`url(#streetGrid_${seed})`} />

        {/* Waterway / River Curves */}
        {isJapan ? (
          /* Kamo River in Kyoto */
          <path
            d="M 120 -20 Q 180 80, 240 140 T 360 220"
            fill="none"
            stroke="rgba(30, 64, 175, 0.25)"
            strokeWidth="28"
            strokeLinecap="round"
          />
        ) : isCalifornia ? (
          /* San Francisco Bay coastline */
          <path
            d="M 380 -20 Q 340 90, 420 220"
            fill="none"
            stroke="rgba(30, 64, 175, 0.22)"
            strokeWidth="45"
          />
        ) : isMountain ? (
          /* Park City Ski Run ridgelines */
          <g fill="none" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="2.5">
            <path d="M-20,30 Q120,80 250,50 T480,90" />
            <path d="M-20,80 Q150,130 300,90 T520,130" />
            <path d="M-20,130 Q180,180 340,130 T520,170" />
          </g>
        ) : (
          /* NYC Hudson / East River */
          <path
            d="M -30 180 Q 200 120, 520 160"
            fill="none"
            stroke="rgba(30, 64, 175, 0.18)"
            strokeWidth="22"
          />
        )}

        {/* Major diagonal arteries / boulevards */}
        <g stroke="rgba(255,255,255,0.7)" strokeWidth="2.8" strokeLinecap="round">
          <line x1="-50" y1={100 + (seed % 40)} x2="550" y2={60 + (seed % 30)} />
          <line x1={80 + (seed % 60)} y1="-20" x2={340 + (seed % 60)} y2="220" />
          <line x1={240 + (seed % 60)} y1="-20" x2={460 + (seed % 60)} y2="220" />
        </g>

        {/* Topographic elevation curves (subtle green contours) */}
        <g fill="none" stroke="rgba(77, 124, 15, 0.5)" strokeWidth="1.4">
          <path d={`M-20,${40 + (seed % 20)} Q150,${110 - (seed % 20)} 320,60 T520,90`} />
          <path d={`M-20,${70 + (seed % 20)} Q160,${140 - (seed % 20)} 330,90 T520,120`} />
          <path d={`M-20,${100 + (seed % 20)} Q170,${170 - (seed % 20)} 340,120 T520,150`} />
          <path d={`M${180 + (seed % 30)},-20 Q350,80 480,40`} />
        </g>

        {/* Urban Reserve / Park Block */}
        <rect
          x={60 + (seed % 80)}
          y={25 + (seed % 40)}
          width="85"
          height="50"
          rx="6"
          fill="rgba(101, 163, 13, 0.4)"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.2"
        />

        {/* The Exact Spade Center Marker: Inverted Black Triangle Pin ▼ */}
        <g transform={`translate(${pinX}, ${pinY})`} filter="url(#pinShadow)">
          {/* Subtle pulse ring on hover */}
          <circle
            cx="0"
            cy="0"
            r={isHovered ? "15" : "11"}
            fill="none"
            stroke="rgba(0, 0, 0, 0.3)"
            strokeWidth="2"
            className="transition-all duration-300"
          />
          {/* Inverted Black Triangle Pin */}
          <polygon
            points="-8,-12 8,-12 0,2"
            fill="#111827"
          />
        </g>
      </svg>

      {/* Coordinate & Location Pill (Top Right) */}
      <div className="absolute top-2.5 right-2.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-mono text-white flex items-center space-x-1.5 shadow-md border border-white/10">
        <Navigation className="w-3 h-3 text-lime-400 rotate-45 shrink-0" />
        <span>{lat.toFixed(4)}, {lng.toFixed(4)}</span>
      </div>

      {/* Location Badge (Bottom Left) */}
      <div className="absolute bottom-2.5 left-2.5 bg-white/95 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-semibold text-neutral-900 shadow-md flex items-center space-x-1.5 border border-white/60">
        <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span>{city}, {region} &bull; {country}</span>
      </div>

      {/* Hover Info Tooltip */}
      {isHovered && (
        <div className="absolute top-2.5 left-2.5 bg-neutral-950/95 backdrop-blur-md text-white text-[11px] px-3 py-1.5 rounded-lg shadow-xl animate-fade-in font-mono border border-white/20">
          <span className="text-lime-400 font-bold block">{merchant}</span>
          <span className="text-emerald-200/80 text-[10px]">{address}</span>
        </div>
      )}
    </div>
  );
}
