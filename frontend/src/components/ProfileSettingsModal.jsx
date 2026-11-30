import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, Wallet, Eye, EyeOff, RotateCcw, KeyRound } from 'lucide-react';
import { isDemoMode, getApiToken, setApiToken } from '../data/api';

export function ProfileSettingsModal({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
}) {
  const [takeHome, setTakeHome] = useState('');
  const [liquidCash, setLiquidCash] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [creditScore, setCreditScore] = useState('');
  const [creditLimitTotal, setCreditLimitTotal] = useState('');
  const [hideAmounts, setHideAmounts] = useState(false);
  const [apiTokenInput, setApiTokenInput] = useState('');

  const demoMode = isDemoMode();

  useEffect(() => {
    if (isOpen) {
      setTakeHome(profile?.monthlyTakeHome ? String(profile.monthlyTakeHome) : '');
      setLiquidCash(
        profile?.liquidCash !== null && profile?.liquidCash !== undefined
          ? String(profile.liquidCash)
          : ''
      );
      setHourlyRate(profile?.hourlyRate ? String(profile.hourlyRate) : '');
      setCreditScore(profile?.creditScore ? String(profile.creditScore) : '');
      setCreditLimitTotal(profile?.creditLimitTotal ? String(profile.creditLimitTotal) : '');
      setHideAmounts(Boolean(profile?.hideAmounts));
      if (!demoMode) {
        setApiTokenInput(getApiToken());
      }
    }
  }, [isOpen, profile, demoMode]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const monthAbbr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][new Date().getMonth()];
    onSaveProfile({
      ...profile,
      monthlyTakeHome: takeHome ? Number(takeHome) : null,
      liquidCash: liquidCash !== '' ? Number(liquidCash) : null,
      hourlyRate: hourlyRate ? Number(hourlyRate) : null,
      creditScore: creditScore ? Number(creditScore) : null,
      creditScoreMonth: creditScore ? (profile?.creditScoreMonth || monthAbbr) : null,
      creditLimitTotal: creditLimitTotal ? Number(creditLimitTotal) : null,
      hideAmounts,
    });
    if (!demoMode) {
      const prevToken = getApiToken();
      const nextToken = apiTokenInput.trim();
      if (nextToken !== prevToken) {
        setApiToken(nextToken);
        onClose();
        window.location.reload();
        return;
      }
    }
    onClose();
  };

  const handleClear = () => {
    setTakeHome('');
    setLiquidCash('');
    setHourlyRate('');
    setCreditScore('');
    setCreditLimitTotal('');
    setHideAmounts(false);
    onSaveProfile({
      monthlyTakeHome: null,
      liquidCash: null,
      hourlyRate: null,
      creditScore: null,
      creditScoreMonth: null,
      creditLimitTotal: null,
      carriedCards: [],
      hideAmounts: false,
    });
    if (!demoMode && getApiToken()) {
      setApiTokenInput('');
      setApiToken('');
      onClose();
      window.location.reload();
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-md rounded-[28px] bg-[#0D1A10] border border-white/15 shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-lime-400" />
              <span>Your Local Numbers</span>
            </h3>
            <p className="text-xs text-emerald-200/70 mt-1">
              Add 2 numbers to unlock Safety Cushion, Paycheck Flow, and Money Pulse.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-200 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-emerald-200/70 mb-1.5">
              Monthly Take-Home Pay ($)
            </label>
            <input
              type="number"
              min="0"
              step="50"
              placeholder="e.g. 8500"
              value={takeHome}
              onChange={(e) => setTakeHome(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08120A] border border-white/15 text-white font-mono text-sm focus:outline-none focus:border-lime-400"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-emerald-200/70 mb-1.5">
              Liquid Cash / Checking + HYSA ($)
            </label>
            <input
              type="number"
              min="0"
              step="100"
              placeholder="e.g. 24000"
              value={liquidCash}
              onChange={(e) => setLiquidCash(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08120A] border border-white/15 text-white font-mono text-sm focus:outline-none focus:border-lime-400"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-emerald-200/70 mb-1.5">
              Effective Hourly Rate ($/hr, optional)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 65 (shows Hours-of-Life saved)"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08120A] border border-white/15 text-white font-mono text-sm focus:outline-none focus:border-lime-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-emerald-200/70 mb-1.5">
                Credit Score (optional)
              </label>
              <input
                type="number"
                min="300"
                max="850"
                placeholder="e.g. 748"
                value={creditScore}
                onChange={(e) => setCreditScore(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#08120A] border border-white/15 text-white font-mono text-sm focus:outline-none focus:border-lime-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-emerald-200/70 mb-1.5">
                Total Credit Limit ($)
              </label>
              <input
                type="number"
                min="0"
                step="500"
                placeholder="e.g. 20000"
                value={creditLimitTotal}
                onChange={(e) => setCreditLimitTotal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#08120A] border border-white/15 text-white font-mono text-sm focus:outline-none focus:border-lime-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 text-xs text-emerald-100">
              {hideAmounts ? <EyeOff className="w-4 h-4 text-lime-400" /> : <Eye className="w-4 h-4 text-lime-400" />}
              <span>Hide dollar amounts on Paycheck Flow</span>
            </div>
            <button
              type="button"
              onClick={() => setHideAmounts((v) => !v)}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                hideAmounts ? 'bg-lime-400 text-neutral-950' : 'bg-white/10 text-emerald-200'
              }`}
            >
              {hideAmounts ? 'Hidden' : 'Visible'}
            </button>
          </div>

          {!demoMode && (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-100 mb-1.5">
                <KeyRound className="w-3.5 h-3.5 text-lime-400" />
                <span>API access token</span>
              </label>
              <input
                type="password"
                autoComplete="off"
                placeholder="Enter Bearer token if required by server"
                value={apiTokenInput}
                onChange={(e) => setApiTokenInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono text-white placeholder-white/30 focus:outline-none focus:border-lime-400"
              />
              <p className="text-[11px] text-emerald-200/50 mt-1">
                Stored only in this browser. Required when your server sets FUNDTRACK_API_TOKEN.
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-emerald-300/80 bg-emerald-950/50 border border-emerald-800/40 rounded-xl px-3 py-2">
            <ShieldCheck className="w-4 h-4 text-lime-400 flex-shrink-0" />
            <span>Stored strictly in your browser&apos;s localStorage. Never sent to any server.</span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-emerald-200/70 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold transition-colors cursor-pointer"
            >
              Save Locally
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
