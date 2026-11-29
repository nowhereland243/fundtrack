import React from 'react';
import { CreditCard, Check } from 'lucide-react';

/**
 * MiniVirtualCard Component
 * Miniature card replica with metallic chips, network badges, and multi-select glow.
 */
export function MiniVirtualCard({
  card,
  isSelected,
  onClick,
  spendAmount = 0,
  txCount = 0,
}) {
  const brand = (card.brand || '').toLowerCase();
  const network = (card.network || '').toLowerCase();
  const isRamp = brand.includes('ramp');
  const isMercury = brand.includes('mercury');
  const isRobinhood = brand.includes('robinhood');
  const isVenmo = brand.includes('venmo');
  const isAmex = brand.includes('amex') || network.includes('american express');
  const isVisa = network.includes('visa');
  const isMastercard = network.includes('mastercard');
  const isApple = brand.includes('apple');

  return (
    <div
      onClick={onClick}
      title={`${card.name} (${card.network}) · Click to filter • Multi-select enabled`}
      className={`group relative w-44 sm:w-48 h-26 shrink-0 rounded-2xl p-3 flex flex-col justify-between cursor-pointer transition-all duration-200 select-none overflow-hidden border shadow-lg ${
        isSelected
          ? 'ring-2 ring-lime-400 border-lime-400/90 shadow-lime-400/20 scale-[1.02] z-10'
          : 'opacity-40 hover:opacity-80 grayscale-[30%] hover:grayscale-0 border-white/10 hover:border-white/30'
      } bg-gradient-to-br ${card.bgGradient} ${card.textColor}`}
    >
      {/* Background Micro Watermark / Pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-10 bg-[radial-gradient(circle_at_top_right,white,transparent)]" />

      {/* Top Row: Mini EMV Chip & Network Branding */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-1.5">
          <div
            className={`w-5 h-3.5 rounded-[4px] border flex items-center justify-center ${
              card.chipType === 'gold' || isRobinhood
                ? 'bg-amber-300 border-amber-500 shadow-xs'
                : card.chipType === 'platinum' || isRamp
                ? 'bg-slate-200 border-slate-400'
                : 'bg-slate-300 border-slate-400'
            }`}
          >
            <div className="w-2.5 h-1.5 border-t border-b border-black/20" />
          </div>
          <span className="text-[9px] opacity-70 font-mono tracking-tighter">)))</span>
        </div>

        {/* Network / Brand Logo */}
        <div className="text-[10px] font-black tracking-tighter uppercase font-mono">
          {isRamp && (
            <span className="px-1.5 py-0.5 rounded bg-lime-400 text-neutral-950 font-black text-[9px] tracking-wider font-sans">
              ramp
            </span>
          )}
          {isMercury && (
            <span className="text-white font-serif font-bold text-xs tracking-wider">
              IO
            </span>
          )}
          {isRobinhood && (
            <span className="text-amber-400 font-bold text-[10px] tracking-wide flex items-center gap-0.5">
              <span>RH</span>
              <span className="text-xs">✦</span>
            </span>
          )}
          {isVenmo && (
            <span className="text-white italic font-extrabold text-[11px] tracking-tight">
              venmo
            </span>
          )}
          {isAmex && (
            <span className="px-1 py-0.2 rounded bg-blue-600 text-white font-extrabold text-[8px] tracking-widest">
              AMEX
            </span>
          )}
          {!isRamp && !isMercury && !isRobinhood && !isVenmo && !isAmex && isVisa && (
            <span className="font-extrabold italic text-[11px] tracking-tight">
              VISA
            </span>
          )}
          {!isRamp && !isMercury && !isRobinhood && !isVenmo && !isAmex && isMastercard && (
            <div className="flex -space-x-1 items-center">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/90 inline-block shadow-2xs" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90 inline-block shadow-2xs" />
            </div>
          )}
          {isApple && <span className="font-bold text-xs"></span>}
        </div>
      </div>

      {/* Middle Row: Card Name & Last 4 */}
      <div className="z-10 min-w-0 pr-1">
        <div className="font-bold text-xs tracking-tight truncate leading-tight flex items-center justify-between">
          <span className="truncate">{card.name.replace(' Card', '')}</span>
        </div>
        <div className="font-mono text-[10px] opacity-75 tracking-wider mt-0.5">
          &bull;&bull;&bull;&bull; {card.last4 || '••••'}
        </div>
      </div>

      {/* Bottom Row: Active Spend Badge & Selection Pill */}
      <div className="flex items-center justify-between z-10 pt-1 border-t border-black/10">
        <div className="font-mono font-bold text-[11px] tracking-tight">
          {spendAmount > 0
            ? `-$${Number(spendAmount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
            : '$0'}
          {txCount > 0 && (
            <span className="text-[9px] opacity-60 font-normal font-sans ml-1">
              ({txCount})
            </span>
          )}
        </div>

        {isSelected ? (
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-lime-400 text-neutral-950 font-bold font-mono text-[9px] shadow-xs">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
            <span>ON</span>
          </div>
        ) : (
          <div className="text-[9px] font-mono opacity-50">OFF</div>
        )}
      </div>
    </div>
  );
}

/**
 * MiniCardDeck Component
 * Renders the dynamic multi-select wallet deck in the Horizon section.
 */
export function MiniCardDeck({
  cards = [],
  selectedCardNames = [],
  onToggleCard,
  onSelectAll,
  onClearAll,
  cardSpendMap = {},
  cardTxCountMap = {},
}) {
  const totalCards = cards.length;
  const isAllSelected = totalCards > 0 && selectedCardNames.length === totalCards;

  return (
    <div className="space-y-3 pt-3.5 border-t border-white/10">
      {/* Deck Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-lime-400/10 text-lime-400 border border-lime-400/20">
            <CreditCard className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-white uppercase tracking-wider text-[11px] font-bold">
                Wallet Deck
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-lime-300">
                {totalCards === 0
                  ? 'No Accounts'
                  : isAllSelected
                  ? `All ${totalCards} Cards Active`
                  : `${selectedCardNames.length} / ${totalCards} Selected`}
              </span>
            </div>
            <p className="text-[10px] text-emerald-200/50 mt-0.5 hidden sm:block">
              Multi-account cashflow filtering &bull; Click to isolate single card, or toggle multiple
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto font-mono text-[11px]">
          <button
            onClick={onSelectAll}
            className={`px-3 py-1.5 rounded-xl transition cursor-pointer border font-sans ${
              isAllSelected
                ? 'bg-lime-400 text-neutral-950 font-bold border-lime-400 shadow-sm'
                : 'bg-white/5 text-emerald-200/80 border-white/10 hover:bg-white/10 hover:text-white'
            }`}
          >
            All Cards ({totalCards})
          </button>
          {!isAllSelected && totalCards > 0 && (
            <button
              onClick={onClearAll}
              className="px-2.5 py-1.5 rounded-xl bg-white/5 text-emerald-300/60 border border-white/10 hover:text-white hover:bg-white/10 transition cursor-pointer font-sans"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Scrollable Deck */}
      {totalCards === 0 ? (
        <div className="py-4 px-4 rounded-2xl bg-white/[0.02] border border-white/5 text-xs font-mono text-emerald-200/50">
          No connected accounts detected in the current transaction dataset.
        </div>
      ) : (
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1 select-none pb-2">
          {cards.map((card) => {
            const isSelected = selectedCardNames.includes(card.name);
            return (
              <MiniVirtualCard
                key={card.id}
                card={card}
                isSelected={isSelected}
                onClick={() => onToggleCard(card.name)}
                spendAmount={cardSpendMap[card.name] || 0}
                txCount={cardTxCountMap[card.name] || 0}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
