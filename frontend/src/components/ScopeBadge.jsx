import React from 'react';
import { HelpCircle } from 'lucide-react';

const SCOPE_STYLES = {
  'FILTERED PERIOD': 'bg-lime-400/15 text-lime-300 border-lime-400/30',
  ADAPTIVE: 'bg-sky-400/15 text-sky-300 border-sky-400/30',
  'LIVE · TODAY': 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
};

export function ScopeBadge({ scope = 'FILTERED PERIOD', label }) {
  const cls = SCOPE_STYLES[scope] || SCOPE_STYLES['FILTERED PERIOD'];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${cls}`}
      title={label || scope}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      <span>{label || scope}</span>
    </span>
  );
}

export function IntentionCue({ text }) {
  if (!text) return null;
  return (
    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-start gap-2 text-[11px] text-emerald-200/65 leading-relaxed">
      <HelpCircle className="w-3.5 h-3.5 text-lime-400 flex-shrink-0 mt-0.5" />
      <span>
        <strong className="font-mono uppercase text-[10px] tracking-wider text-emerald-300 mr-1.5">
          Intention:
        </strong>
        {text}
      </span>
    </div>
  );
}
