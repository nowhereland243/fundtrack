import React, { useState } from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionBanner } from './ScopeBadge';
import { parseTruthInLendingText } from '../data/healthMetricsEngine';
import { FileText, Pencil, Check, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';

function formatOrdinalDay(day) {
  const n = Number(day);
  if (!n || Number.isNaN(n)) return '';
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function CardPayoffCard({
  payoffPlan,
  extraMonthly = 400,
  onChangeExtraMonthly,
  walletCards = [],
  onSaveCardEntry,
  onSaveCreditPulse,
}) {
  const [showEditor, setShowEditor] = useState(false);
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState(
    payoffPlan?.creditPulse?.creditLimitTotal ? String(payoffPlan.creditPulse.creditLimitTotal) : ''
  );

  // 4 lightweight optional fields + Truth-in-Lending statement parser
  const [selectedAccount, setSelectedAccount] = useState(walletCards[0]?.name || 'Chase Sapphire');
  const [statementText, setStatementText] = useState('');
  const [manualBalInput, setManualBalInput] = useState('');
  const [manualAprInput, setManualAprInput] = useState('');
  const [manualMinInput, setManualMinInput] = useState('35');
  const [manualDueInput, setManualDueInput] = useState('15');
  const [manualPromoInput, setManualPromoInput] = useState('');

  if (!payoffPlan) return null;

  const creditPulse = payoffPlan.creditPulse || {};
  const cards = payoffPlan.cards || [];

  const handleParseText = () => {
    const parsed = parseTruthInLendingText(statementText);
    if (parsed.apr !== null) setManualAprInput(String(parsed.apr));
    if (parsed.balance !== null) setManualBalInput(String(parsed.balance));
  };

  const handleSaveCard = (e) => {
    e.preventDefault();
    const acc = selectedAccount.trim() || walletCards[0]?.name || 'Credit Card';
    if (!onSaveCardEntry) return;
    onSaveCardEntry({
      account: acc,
      balance: Number(manualBalInput) || 0,
      apr: Number(manualAprInput) || 0,
      minPayment: Number(manualMinInput) || 35,
      dueDay: manualDueInput ? Number(manualDueInput) : null,
      promoEnds: manualPromoInput.trim(),
    });
    setShowEditor(false);
    setStatementText('');
  };

  const handleSaveLimit = (e) => {
    e.preventDefault();
    if (onSaveCreditPulse) {
      onSaveCreditPulse({
        creditLimitTotal: limitInput ? Number(limitInput) : null,
      });
    }
    setEditingLimit(false);
  };

  // Auto-Hide Rule: zero carried balance & zero interest charges in 90d -> calm confirmation pill
  if (cards.length === 0 && !payoffPlan.hasInterestOrDebt && !showEditor) {
    return (
      <Card showContour={false} className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/12 border border-emerald-400/25 text-xs font-mono font-semibold text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>All cards paid in full · $0 interest</span>
          </span>
          <span className="text-xs text-emerald-200/65 hidden sm:inline">
            Zero carried balances or interest charges detected.
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowEditor(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-lime-300 transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add carried balance</span>
          </button>
          <ScopeBadge scope="LIVE · TODAY" />
        </div>
      </Card>
    );
  }

  const utilizationPct = creditPulse.utilizationPct;
  const utilizationColor =
    utilizationPct === null || utilizationPct === undefined
      ? '#4ADE80'
      : utilizationPct < 10
      ? '#4ADE80'
      : utilizationPct < 30
      ? '#38BDF8'
      : '#E5B869';

  const isChargingInterest = creditPulse.interestLeakStatus === 'charging';

  return (
    <Card showContour={false} className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[17px] font-bold text-white tracking-tight">
            Smart Card Payoff
          </h3>
          <p className="text-xs text-emerald-200/75 mt-0.5">
            Deterministic payoff order (highest APR first) &middot; factual utilization &amp; interest leak status
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => setShowEditor((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-lime-300 transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            <Plus className="w-3 h-3 flex-shrink-0" />
            <span>{showEditor ? 'Hide Card Form' : 'Add / Edit Card APR'}</span>
          </button>
          <ScopeBadge scope="LIVE · TODAY" />
        </div>
      </div>

      <IntentionBanner text="Always pay the minimum on 0% cards, put every extra dollar on the highest-APR card first, and watch promo end dates." />

      {/* 2-Column Interior: Left = Card Health (Factual Only), Right = Smart Payoff Order */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: CARD HEALTH · FACTUAL ONLY */}
        <div className="lg:col-span-4 p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-emerald-200/65">
                CARD HEALTH &middot; FACTUAL ONLY
              </span>
              <button
                type="button"
                onClick={() => setEditingLimit((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-lime-400 hover:underline cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>{editingLimit ? 'Cancel' : creditPulse.creditLimitTotal ? 'Edit Limit' : 'Set Limit'}</span>
              </button>
            </div>

            {editingLimit ? (
              <form onSubmit={handleSaveLimit} className="mt-3 space-y-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-mono text-emerald-200/65 mb-1">
                    Total Credit Limit ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    placeholder="e.g. 20000"
                    value={limitInput}
                    onChange={(e) => setLimitInput(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#08120A] border border-white/15 text-white font-mono tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-lime-400 text-neutral-950 font-bold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Locally</span>
                </button>
              </form>
            ) : (
              <div className="mt-3 space-y-3">
                {/* Factual Card Utilization % (only shown when real credit_limit exists) */}
                <div>
                  <div className="text-[11px] text-emerald-200/65">Card Utilization</div>
                  {utilizationPct !== null && utilizationPct !== undefined && creditPulse.creditLimitTotal ? (
                    <div className="mt-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="text-2xl font-black font-mono tabular-nums"
                          style={{ color: utilizationColor }}
                        >
                          {utilizationPct}%
                        </span>
                        <span className="text-[11px] font-mono text-emerald-200/65 tabular-nums">
                          ${Math.round(creditPulse.totalBalance || 0).toLocaleString()} / ${Math.round(creditPulse.creditLimitTotal / 1000)}k
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.max(3, utilizationPct))}%`,
                            backgroundColor: utilizationColor,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1 flex items-center justify-between text-xs font-mono text-emerald-200/70">
                      <span>No credit limit set</span>
                      <button
                        type="button"
                        onClick={() => setEditingLimit(true)}
                        className="text-lime-400 hover:underline cursor-pointer"
                      >
                        Set Limit &rarr;
                      </button>
                    </div>
                  )}
                </div>

                {/* Factual Interest Leak Status */}
                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-emerald-200/65 whitespace-nowrap">Interest Leak (90d)</span>
                  <span
                    className={`font-bold tabular-nums whitespace-nowrap ${
                      isChargingInterest ? 'text-[#E5B869]' : 'text-emerald-300'
                    }`}
                  >
                    {isChargingInterest
                      ? `$${Math.round(creditPulse.totalInterestDetected || 0).toLocaleString()} detected`
                      : '$0 interest detected'}
                  </span>
                </div>

                {/* Factual On-Time Streak */}
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-emerald-200/65 whitespace-nowrap">On-Time Streak</span>
                  <span className="font-bold text-white tabular-nums whitespace-nowrap">
                    {creditPulse.onTimeStreakMonths || 0} mos &middot; Zero late fees
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: SMART PAYOFF ORDER (DETERMINISTIC MATH · NO GUESSING) */}
        <div className="lg:col-span-8 p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-emerald-200/65">
              SMART PAYOFF ORDER (DETERMINISTIC MATH &middot; NO GUESSING)
            </span>
            {cards.length > 0 && onChangeExtraMonthly && (
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="text-emerald-200/75 tabular-nums">
                  Extra: <strong className="text-lime-400">${extraMonthly}/mo</strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="1500"
                  step="25"
                  value={extraMonthly}
                  onChange={(e) => onChangeExtraMonthly(Number(e.target.value))}
                  className="w-28 accent-lime-400 cursor-pointer"
                />
              </div>
            )}
          </div>

          {cards.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#08120A]/60 border border-white/10 text-xs text-emerald-200/75 flex flex-wrap items-center justify-between gap-3">
              <span>Zero carried credit card balances detected — you&apos;re paying in full.</span>
              <button
                type="button"
                onClick={() => setShowEditor(true)}
                className="text-lime-400 font-mono hover:underline cursor-pointer"
              >
                Add a card balance &rarr;
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cards.map((c) => {
                const isAttack = c.rule === 'PAY_EXTRA_HERE';
                const isShielded = c.rule === 'MIN_ONLY_SHIELDED';
                return (
                  <div
                    key={c.account}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      isAttack
                        ? 'bg-emerald-500/10 border-emerald-400/35'
                        : 'bg-[#08120A]/60 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase whitespace-nowrap flex-shrink-0 ${
                            isAttack
                              ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/35'
                              : isShielded
                              ? 'bg-sky-400/15 text-sky-300 border border-sky-400/30'
                              : 'bg-white/10 text-emerald-200 border border-white/15'
                          }`}
                        >
                          {c.ruleLabel}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {c.account} ({c.apr > 0 ? `${c.apr}% APR` : '0% Promo'})
                        </span>
                        <span className="text-xs font-mono text-emerald-200/70 tabular-nums whitespace-nowrap">
                          &middot; Balance ${Math.round(c.balance).toLocaleString('en-US')}
                        </span>
                      </div>
                      {c.dueDay && (
                        <div className="text-[11px] font-mono text-emerald-200/60 tabular-nums">
                          Due {formatOrdinalDay(c.dueDay)} of month &bull; Min ${Math.round(c.minPayment || 35)}/mo
                        </div>
                      )}
                      {c.promoWarning && (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E5B869]/15 border border-[#E5B869]/40 text-[11px] font-mono text-[#E5B869] tabular-nums whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                          <span>0% promo ends in {Math.max(0, c.daysUntilPromoEnd)} days</span>
                        </div>
                      )}
                    </div>

                    <div className="text-left sm:text-right flex-shrink-0 text-xs font-mono tabular-nums">
                      {isAttack ? (
                        <span className="text-emerald-300 font-bold">
                          Put extra ${extraMonthly}/mo &rarr; saves ${Math.round(c.monthlyInterestSavedWithExtra)}/mo interest
                        </span>
                      ) : isShielded ? (
                        <span className="text-sky-300 font-bold">
                          {c.promoLabel ? `0% until ${c.promoLabel} · ` : ''}Pay ${Math.round(c.minPayment || 35)} min only
                        </span>
                      ) : (
                        <span className="text-emerald-200/80">
                          Pay ${Math.round(c.minPayment || 35)}/mo min
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-emerald-200/70 tabular-nums">
                <span>
                  Avalanche payoff: <strong className="text-white">{payoffPlan.avalanche.months} mos</strong> (${payoffPlan.avalanche.totalInterest.toLocaleString()} total interest)
                </span>
                {payoffPlan.interestSavedAvalanche > 0 && (
                  <span className="text-lime-400 font-bold">
                    Saves ${payoffPlan.interestSavedAvalanche.toLocaleString()} vs. Snowball
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible 4-Field Card & Statement APR Editor */}
      {showEditor && (
        <form onSubmit={handleSaveCard} className="p-4 rounded-2xl bg-[#08120A] border border-white/15 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-200/80">
            <FileText className="w-3.5 h-3.5 text-lime-400" />
            <span>Add / Update Carried Card (4 optional fields + Truth-in-Lending statement parser, stays 100% local)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="text"
              placeholder="Card Name (e.g. Chase Sapphire)"
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Balance ($)"
              value={manualBalInput}
              onChange={(e) => setManualBalInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <input
              type="number"
              step="0.01"
              placeholder="APR (%)"
              value={manualAprInput}
              onChange={(e) => setManualAprInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <input
              type="number"
              step="1"
              placeholder="Min Payment ($)"
              value={manualMinInput}
              onChange={(e) => setManualMinInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <input
              type="text"
              placeholder="0% Promo Ends (YYYY-MM)"
              value={manualPromoInput}
              onChange={(e) => setManualPromoInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Optional: Paste statement text containing 'Purchase APR 21.99%' and 'New Balance $2,100.00'..."
            value={statementText}
            onChange={(e) => setStatementText(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleParseText}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-lime-300 font-mono cursor-pointer"
            >
              Auto-Extract APR &amp; Balance
            </button>
            <input
              type="number"
              min="1"
              max="31"
              placeholder="Due Day (1-31)"
              value={manualDueInput}
              onChange={(e) => setManualDueInput(e.target.value)}
              className="w-32 px-2.5 py-1.5 rounded-lg bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-lime-400 text-neutral-950 font-bold cursor-pointer"
            >
              Save Card Locally
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}
