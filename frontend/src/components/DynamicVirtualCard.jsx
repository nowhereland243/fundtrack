import React from 'react';
import { ShieldCheck, Lock, Wifi } from 'lucide-react';
import { resolveCardTheme } from '../data/cardCatalog';

/**
 * DynamicVirtualCard
 * Renders a realistic payment rail card styled dynamically from the transaction's
 * account name and payment method via `resolveCardTheme` (zero hardcoded PII).
 */
export default function DynamicVirtualCard({ transaction, cardInfo }) {
  const accountName = transaction?.account || cardInfo?.account || 'Primary Account';
  const paymentMethod = transaction?.paymentMethod || '';
  const merchantName = transaction?.merchantName || transaction?.payee || 'Merchant';
  const theme = resolveCardTheme(accountName, paymentMethod);

  return (
    <div className="space-y-4">
      {/* 1. PHYSICAL VIRTUAL CARD */}
      <div
        className={`relative w-full aspect-[1.586/1] max-w-[340px] mx-auto rounded-[22px] p-5 overflow-hidden select-none transition-all duration-300 transform hover:scale-[1.02] bg-gradient-to-br ${theme.bgGradient} ${theme.textColor} border ${theme.borderStyle} shadow-2xl`}
      >
        {/* Subtle Guilloche / Contour Line Background Art */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `radial-gradient(circle at 80% 20%, ${theme.watermarkColor} 0%, transparent 60%), repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 8px, ${theme.watermarkColor} 9px, transparent 10px)`,
          }}
        />

        {/* Card Header: Brand & Status Light */}
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse shadow-sm shadow-lime-400" />
            <span className="font-mono text-[11px] tracking-wider uppercase font-bold opacity-90">
              Active Rail
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Wifi className="w-3.5 h-3.5 opacity-60 rotate-90" />
            <span className="font-mono text-xs font-black tracking-tight uppercase">{theme.brand}</span>
          </div>
        </div>

        {/* Card Middle: EMV Chip & Tier Watermark */}
        <div className="mt-4 flex items-center justify-between relative z-10">
          {/* Metallic EMV Chip */}
          <div
            className={`w-11 h-8 rounded-lg border flex items-center justify-center relative overflow-hidden shadow-inner ${
              theme.chipType === 'gold'
                ? 'bg-gradient-to-tr from-amber-400 via-amber-200 to-amber-500 border-amber-600/60 shadow-amber-900/40'
                : theme.chipType === 'platinum'
                ? 'bg-gradient-to-tr from-slate-200 via-white to-slate-400 border-slate-500/60 shadow-slate-900/40'
                : 'bg-gradient-to-tr from-slate-300 via-slate-100 to-slate-400 border-slate-400 shadow-slate-800/30'
            }`}
          >
            <div className="w-6 h-5 border-t border-b border-black/30 rounded-xs flex flex-col justify-between py-0.5">
              <div className="w-full h-px bg-black/20" />
              <div className="w-full h-px bg-black/20" />
            </div>
          </div>

          <div className="text-right">
            <span className="font-mono text-[10px] tracking-[0.2em] font-extrabold opacity-75 uppercase">
              {theme.tierLabel}
            </span>
          </div>
        </div>

        {/* Card Footer: Masked Number, Account Name, Network Badge */}
        <div className="mt-5 space-y-1.5 relative z-10">
          <div className="font-mono text-base tracking-[0.22em] font-bold drop-shadow-sm">
            {theme.cardNumber}
          </div>

          <div className="flex items-end justify-between pt-1">
            <div className="min-w-0 pr-2">
              <div className="font-mono text-[10px] tracking-wider uppercase font-semibold truncate">
                {accountName}
              </div>
              <div className="font-mono text-[9px] opacity-60 tracking-tight truncate">
                {theme.issuer} &bull; VERIFIED LEDGER RAIL
              </div>
            </div>

            {/* Network Badge */}
            <div className="font-mono font-bold text-xs shrink-0">
              {theme.network === 'American Express' ? (
                <div className="px-1.5 py-0.5 rounded bg-blue-700 text-white font-extrabold text-[9px] tracking-widest border border-blue-400/40">
                  AMEX
                </div>
              ) : theme.network.includes('Mastercard') ? (
                <div className="flex -space-x-1.5 items-center">
                  <div className="w-4 h-4 rounded-full bg-rose-500/95 shadow-sm" />
                  <div className="w-4 h-4 rounded-full bg-amber-400/90 shadow-sm" />
                </div>
              ) : (
                <div className="text-sm font-extrabold italic tracking-tight font-sans">
                  {theme.network.includes('ACH') ? 'ACH' : 'VISA'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. CARD POLICY & RAIL DRAWER */}
      <div className="rounded-2xl border border-white/10 bg-[#08120A]/95 p-4 space-y-3 font-sans text-xs shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
            <span className="font-semibold text-white tracking-tight truncate">
              {theme.productFullName}
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-emerald-300 shrink-0">
            {theme.network}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <div className="text-[10px] font-mono text-emerald-200/50 uppercase tracking-wider">
              Account Classification
            </div>
            <div className="font-medium text-slate-200 mt-0.5">
              {theme.policyType}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono text-emerald-200/50 uppercase tracking-wider">
              Rail Capacity
            </div>
            <div className="font-mono font-bold text-lime-400 mt-0.5">
              {theme.spendingLimit}
            </div>
          </div>
        </div>

        {/* Lock to Merchant Badge */}
        <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-200/80">
          <div className="flex items-center gap-1.5 font-mono min-w-0">
            <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate">Matched to {merchantName.slice(0, 18)}</span>
          </div>
          <span className="font-mono text-emerald-300 font-semibold whitespace-nowrap">
            {theme.benefit.split('·')[0].trim()}
          </span>
        </div>
      </div>
    </div>
  );
}
