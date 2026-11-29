import React, { useState, useRef, useEffect } from 'react';
import { RefreshCw, Sparkles, Palette, Check, Wallet, Upload, Terminal, ArrowLeft } from 'lucide-react';
import { FUNDTRACK_THEMES } from '../data/themes';

export function Navbar({
  summary,
  onRefresh,
  isRefreshing,
  dataSource = 'live',
  onOpenAskAi,
  onOpenProfileModal,
  hasProfileNumbers = false,
  themeId = 'obsidian',
  onSelectTheme,
  onGoHome,
  onOpenCsvModal,
  onOpenSetupWizard,
  showHomeLink = false,
}) {
  const total = summary?.totalSpend || 0;
  const avg = summary?.avgMonthlySpend || 0;
  const discretionaryPct = summary?.discretionaryPct || 0;
  const isLocalCsv = dataSource === 'local-csv';
  const isDemo = dataSource === 'demo' || dataSource === 'demo-fallback';

  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteRef = useRef(null);
  const activeTheme = FUNDTRACK_THEMES.find((t) => t.id === themeId) || FUNDTRACK_THEMES[0];

  useEffect(() => {
    if (!paletteOpen) return undefined;
    const handleOutside = (e) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target)) {
        setPaletteOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [paletteOpen]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#08120A]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-1.5 sm:gap-4 h-16 sm:h-20">
          {/* Pure Clean Typography (No Logo) + Explicit Home Exit in Demo */}
          <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0">
            {showHomeLink && onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                title="Exit Demo and return to FundTrack Home"
                aria-label="Back to Home"
                className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-lime-400/50 text-xs font-semibold text-white transition-all cursor-pointer flex-shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-lime-400" />
                <span className="hidden sm:inline">Home</span>
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                {showHomeLink && onGoHome ? (
                  <button
                    type="button"
                    onClick={onGoHome}
                    title="Back to FundTrack Overview"
                    className="font-extrabold tracking-tight text-white hover:text-lime-300 transition-colors text-[15px] sm:text-2xl font-sans cursor-pointer truncate"
                  >
                    FUNDTRACK
                  </button>
                ) : (
                  <span className="font-extrabold tracking-tight text-white text-[15px] sm:text-2xl font-sans truncate">
                    FUNDTRACK
                  </span>
                )}
                <span className="hidden sm:inline-block text-[10px] uppercase font-mono tracking-widest px-2.5 py-0.5 rounded-full bg-white/10 text-emerald-300 border border-white/15">
                  OSS
                </span>
              </div>
              <p className="text-[11px] text-emerald-200/60 hidden sm:block tracking-wide mt-0.5">
                Living Expense Intelligence &bull; Continuous Financial Forensics
              </p>
            </div>
          </div>

          {/* Quick Metrics in Header (Desktop) */}
          <div className="hidden lg:flex items-center gap-3 font-mono text-xs">
            <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2 shadow-xs">
              <span className="text-emerald-200/60 uppercase text-[10px] tracking-wider">Total:</span>
              <span className="font-bold text-white tracking-tight">
                ${total.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2 shadow-xs">
              <span className="text-emerald-200/60 uppercase text-[10px] tracking-wider">Burn:</span>
              <span className="font-bold text-lime-400 tracking-tight">
                ${avg.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}/mo
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2 shadow-xs">
              <span className="text-emerald-200/60 uppercase text-[10px] tracking-wider">Discretionary:</span>
              <span className="font-bold text-emerald-300 tracking-tight">{discretionaryPct}%</span>
            </div>
          </div>

          {/* Controls & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            {/* Luxury Palette Switcher */}
            {onSelectTheme && (
              <div className="relative" ref={paletteRef}>
                <button
                  onClick={() => setPaletteOpen((o) => !o)}
                  title={`Theme: ${activeTheme.name}`}
                  aria-label="Switch color palette"
                  className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-lime-400/40 text-xs font-medium text-emerald-100 hover:text-white transition-all cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 text-lime-400" />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/30"
                    style={{ backgroundColor: activeTheme.swatches[2] }}
                  />
                </button>

                {paletteOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0D1A10]/98 border border-white/15 shadow-2xl backdrop-blur-2xl p-2 z-50">
                    <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-emerald-200/60">
                      Palette Atmosphere
                    </div>
                    <div className="space-y-1 mt-1">
                      {FUNDTRACK_THEMES.map((theme) => {
                        const isSelected = theme.id === themeId;
                        return (
                          <button
                            key={theme.id}
                            onClick={() => {
                              onSelectTheme(theme.id);
                              setPaletteOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white/10 border border-lime-400/40 text-white'
                                : 'hover:bg-white/5 border border-transparent text-emerald-100/80'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="flex items-center -space-x-1 flex-shrink-0">
                                {theme.swatches.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-3.5 h-3.5 rounded-full border border-white/25"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">{theme.name}</div>
                                <div className="text-[10px] text-emerald-200/60 truncate">{theme.subtitle}</div>
                              </div>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Local Profile ("My Numbers") */}
            {onOpenProfileModal && (
              <button
                onClick={onOpenProfileModal}
                title="Set Monthly Take-Home & Liquid Cash locally"
                className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  hasProfileNumbers
                    ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-200 hover:border-lime-400/50'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-lime-400/40 text-emerald-100'
                }`}
              >
                <Wallet className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                <span className="hidden md:inline">My Numbers</span>
              </button>
            )}

            {/* Local CSV Trial Button (Demo & Local CSV modes) */}
            {onOpenCsvModal && (isDemo || isLocalCsv) && (
              <button
                type="button"
                onClick={onOpenCsvModal}
                title="Try FundTrack with your own bank CSV (100% in-browser)"
                className="hidden sm:flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-lime-400/40 text-xs font-medium text-emerald-100 hover:text-white whitespace-nowrap transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                <span className="hidden lg:inline">Load My CSV</span>
              </button>
            )}

            {/* Setup Wizard Button */}
            {onOpenSetupWizard && (
              <button
                type="button"
                onClick={onOpenSetupWizard}
                title="Self-hosting quickstart & Claude/ChatGPT MCP config"
                className="hidden sm:flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-lime-400/40 text-xs font-medium text-emerald-100 hover:text-white whitespace-nowrap transition-all cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                <span className="hidden xl:inline">Get Started</span>
              </button>
            )}

            {/* Ask Claude / GPT Redacted Context Exporter */}
            {onOpenAskAi && (
              <button
                onClick={onOpenAskAi}
                title="Export redacted zero-PII financial context for Claude or ChatGPT"
                className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#0D1A10]/90 hover:bg-[#142718] border border-lime-400/30 hover:border-lime-400/60 text-[11px] sm:text-xs font-semibold text-lime-300 hover:text-lime-200 whitespace-nowrap transition-all shadow-sm backdrop-blur-md cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-lime-400 flex-shrink-0" />
                <span className="hidden sm:inline">Ask Claude / GPT</span>
                <span className="sm:hidden">Ask AI</span>
              </button>
            )}

            {/* Mode / Sync Indicator */}
            <div className="hidden md:flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-950/60 px-3 py-1.5 rounded-full border border-emerald-800/50 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLocalCsv
                    ? 'bg-lime-400 animate-pulse'
                    : isDemo
                    ? 'bg-amber-400'
                    : 'bg-lime-400 animate-pulse'
                }`}
              />
              <span
                className={`font-mono font-semibold ${
                  isLocalCsv ? 'text-lime-300' : isDemo ? 'text-amber-300' : 'text-lime-400'
                }`}
              >
                {isLocalCsv
                  ? 'LOCAL CSV · PRIVATE'
                  : dataSource === 'demo'
                  ? 'DEMO MODE'
                  : dataSource === 'demo-fallback'
                  ? 'DEMO FALLBACK'
                  : 'LIVE SYNC'}
              </span>
            </div>

            {/* Refresh */}
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Sync Analytics Data"
              className="p-1.5 sm:p-2 rounded-xl bg-white/5 border border-white/10 hover:border-lime-400/40 text-emerald-200 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-lime-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
