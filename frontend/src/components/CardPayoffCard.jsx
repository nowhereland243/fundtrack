import React, { useState } from 'react';
import { Card } from './tremor/Card';
import { ScopeBadge, IntentionCue } from './ScopeBadge';
import { parseTruthInLendingText } from '../data/healthMetricsEngine';
import { CreditCard, ChevronDown, ChevronRight, ShieldCheck, FileText } from 'lucide-react';

export function CardPayoffCard({
  payoffPlan,
  extraMonthly,
  onChangeExtraMonthly,
  walletCards = [],
  onSaveManualApr,
}) {
  const [isExpanded, setIsExpanded] = useState(Boolean(payoffPlan?.hasInterestOrDebt));
  const [showImport, setShowImport] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(walletCards[0]?.name || '');
  const [statementText, setStatementText] = useState('');
  const [manualAprInput, setManualAprInput] = useState('');
  const [manualBalInput, setManualBalInput] = useState('');

  if (!payoffPlan) return null;

  // Auto-collapsed calm state when $0 interest & $0 revolving debt
  if (!payoffPlan.hasInterestOrDebt && !isExpanded) {
    return (
      <Card showContour={false} className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-lime-400" />
            <span className="text-xs sm:text-sm font-semibold text-white">
              Zero Card Interest Detected — Paid in Full
            </span>
            <ScopeBadge scope="LIVE · TODAY" />
          </div>
          <button
            onClick={() => setIsExpanded(true)}
            className="inline-flex items-center gap-1 text-xs font-mono text-lime-400 hover:underline cursor-pointer"
          >
            <span>Add Statement APR</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </Card>
    );
  }

  const handleParseText = () => {
    const parsed = parseTruthInLendingText(statementText);
    if (parsed.apr !== null) setManualAprInput(String(parsed.apr));
    if (parsed.balance !== null) setManualBalInput(String(parsed.balance));
  };

  const handleSaveManual = (e) => {
    e.preventDefault();
    const acc = selectedAccount || walletCards[0]?.name || 'Credit Card';
    if (!onSaveManualApr) return;
    onSaveManualApr(acc, {
      apr: Number(manualAprInput) || 0,
      balance: Number(manualBalInput) || 0,
    });
    setShowImport(false);
    setStatementText('');
  };

  return (
    <Card showContour={false} className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold text-white">Card Payoff &amp; APR Optimizer</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-lime-300 cursor-pointer"
          >
            <FileText className="w-3 h-3" />
            <span>{showImport ? 'Hide Statement Parser' : 'Paste Statement APR'}</span>
          </button>
          {!payoffPlan.hasInterestOrDebt && (
            <button
              onClick={() => setIsExpanded(false)}
              className="text-xs font-mono text-emerald-200/70 hover:text-white cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}
          <ScopeBadge scope="LIVE · TODAY" />
        </div>
      </div>

      {payoffPlan.cards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {payoffPlan.cards.map((c) => (
            <div key={c.account} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">{c.account}</div>
                <div className="text-[11px] font-mono text-emerald-200/65 mt-0.5">
                  Source: <span className="uppercase text-lime-300">{c.source}</span> &bull; {c.apr}% APR
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-bold font-mono text-amber-300">
                  ${c.balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </div>
                <div className="text-[10px] font-mono text-emerald-200/60">
                  ~${c.monthlyInterest.toFixed(2)}/mo interest
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {payoffPlan.cards.length > 0 && (
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-emerald-200/80">
              Extra monthly payment toward cards: <strong className="text-lime-400">${extraMonthly}/mo</strong>
            </span>
            <input
              type="range"
              min="0"
              max="1500"
              step="25"
              value={extraMonthly}
              onChange={(e) => onChangeExtraMonthly(Number(e.target.value))}
              className="w-48 accent-lime-400 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-[#08120A] border border-lime-400/30">
              <div className="text-[10px] uppercase text-lime-400">Avalanche (Highest APR First)</div>
              <div className="text-base font-bold text-white mt-1">
                {payoffPlan.avalanche.months} months &bull; ${payoffPlan.avalanche.totalInterest.toLocaleString()} interest
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#08120A] border border-white/10">
              <div className="text-[10px] uppercase text-emerald-200/60">Snowball (Smallest Balance First)</div>
              <div className="text-base font-bold text-white mt-1">
                {payoffPlan.snowball.months} months &bull; ${payoffPlan.snowball.totalInterest.toLocaleString()} interest
              </div>
            </div>
          </div>
        </div>
      )}

      {showImport && (
        <form onSubmit={handleSaveManual} className="p-4 rounded-2xl bg-[#08120A] border border-white/15 space-y-3 text-xs">
          <div className="text-[11px] font-mono text-emerald-200/80">
            Local Truth-in-Lending Statement Parser (stays 100% in your browser)
          </div>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#0D1A10] border border-white/15 text-white font-mono"
          >
            {walletCards.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <textarea
            rows={3}
            placeholder="Paste statement text containing 'Purchase APR 24.99%' and 'New Balance $2,450.00'..."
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
              step="0.01"
              placeholder="APR %"
              value={manualAprInput}
              onChange={(e) => setManualAprInput(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Balance $"
              value={manualBalInput}
              onChange={(e) => setManualBalInput(e.target.value)}
              className="w-32 px-2.5 py-1.5 rounded-lg bg-[#0D1A10] border border-white/15 text-white font-mono"
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-lime-400 text-neutral-950 font-bold cursor-pointer"
            >
              Save Locally
            </button>
          </div>
        </form>
      )}

      <IntentionCue text="Detects interest automatically from Plaid liabilities, ledger interest charges, or local statement text. Never guesses an external score." />
    </Card>
  );
}
