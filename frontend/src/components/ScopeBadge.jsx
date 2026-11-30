import React from 'react';
import { HelpCircle } from 'lucide-react';

const SCOPE_STYLES = {
  'FILTERED PERIOD': 'bg-lime-400/12 text-lime-300 border-lime-400/25',
  ADAPTIVE: 'bg-sky-400/12 text-sky-300 border-sky-400/25',
  'LIVE · TODAY': 'bg-emerald-400/12 text-emerald-300 border-emerald-400/25',
};

export function ScopeBadge({ scope = 'FILTERED PERIOD', label }) {
  const cls = SCOPE_STYLES[scope] || SCOPE_STYLES['FILTERED PERIOD'];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-[0.08em] border whitespace-nowrap ${cls}`}
      title={label || scope}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
      <span>{label || scope}</span>
    </span>
  );
}

export function IntentionBanner({ text }) {
  if (!text) return null;
  const normalized = /^how to read this:/i.test(text.trim())
    ? text.trim()
    : `How to read this: ${text.trim()}`;

  return (
    <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-emerald-400/20 flex items-start gap-2.5 text-[12px] text-slate-200/85 leading-relaxed">
      <span className="text-[9.5px] font-mono font-bold uppercase tracking-[0.12em] text-emerald-300 flex-shrink-0 mt-0.5">
        INTENTION
      </span>
      <span>{normalized}</span>
    </div>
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
