import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Upload,
  Terminal,
  ExternalLink,
  Github,
  Clock,
  CheckCircle2,
  Star,
  Bot,
} from 'lucide-react';
import {
  HERO_COMMAND_TABS,
  CORE_PILLARS,
  ENRICHMENT_SAMPLES,
  BANK_CONNECTIONS,
  SAFETY_CERTIFICATIONS,
  SETUP_PATHS,
  LANDING_COPY,
  GITHUB_REPO_URL,
} from '../data/onboardingConfig';

const CHAPTER_TABS = [
  { id: 'pulse', label: 'Pulse', statLabel: 'MONEY PULSE', statValue: '84 / 100' },
  { id: 'cashflow', label: 'Cashflow', statLabel: 'SAVINGS HEADROOM', statValue: '24.2%' },
  { id: 'habits', label: 'Habits', statLabel: 'LITTLE TAPS (<$25)', statValue: '$1,840 / yr' },
  { id: 'bills', label: 'Bills & Cards', statLabel: 'RECURRING RUN-RATE', statValue: '$612 / mo' },
  { id: 'future', label: 'Future', statLabel: '10Y COMPOUND', statValue: '+$114,900' },
  { id: 'receipts', label: 'Receipts', statLabel: 'LEDGER SEARCH', statValue: '2,391 txs' },
];

function renderConnectionMark(id) {
  if (id === 'plaid') {
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" fill="#18280E" />
        <path
          d="M18 7l5 5-5 5-5-5 5-5zm-6 6l5 5-5 5-5-5 5-5zm12 0l5 5-5 5-5-5 5-5zm-6 6l5 5-5 5-5-5 5-5z"
          fill="none"
          stroke="#B2EB76"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === 'simplefin') {
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        <rect width="36" height="36" fill="#093328" />
        <path
          d="M8 22c3.5-6 16.5-6 20 0M10 22v4M26 22v4M18 17v9"
          fill="none"
          stroke="#BAEBC2"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="12" r="2.2" fill="#B2EB76" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
      <rect width="36" height="36" fill="#F4FAED" stroke="#D8E5CA" />
      <path
        d="M12 9h8l5 5v13a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z"
        fill="none"
        stroke="#18280E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M14 19h8M14 23h5" stroke="#3F7308" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function renderSafetyEmblem(id) {
  const stroke = '#B2EB76';
  if (id === 'openssf') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <rect width="32" height="32" fill="#233814" />
        <path d="M16 7l7 3v5c0 4.5-3 8.2-7 9.8-4-1.6-7-5.3-7-9.8v-5l7-3z" fill="none" stroke={stroke} strokeWidth="1.7" />
        <path d="M13 16l2 2 4-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'codeql') {
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
        <rect width="32" height="32" fill="#233814" />
        <path d="M12 12l-4 4 4 4M20 12l4 4-4 4M17.5 10l-3 12" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
      <rect width="32" height="32" fill="#233814" />
      <rect x="9" y="9" width="14" height="14" fill="none" stroke={stroke} strokeWidth="1.7" />
      <path d="M13 16l2 2 4-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EditorialLandingPage({
  summary,
  copyTone = 'pro',
  onChangeCopyTone,
  designVariant = 'c',
  onSelectDesign,
  onLaunchDemo,
  onOpenCsvModal,
  onOpenSetupWizard,
}) {
  const [activeCmdId, setActiveCmdId] = useState('docker');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState('pulse');
  const [activeSampleIdx, setActiveSampleIdx] = useState(0);

  const isEli5 = copyTone === 'eli5' || copyTone === 'genz';
  const copy = LANDING_COPY[isEli5 ? 'eli5' : 'pro'];
  const activeSample = ENRICHMENT_SAMPLES[activeSampleIdx] || ENRICHMENT_SAMPLES[0];
  const activeCmd =
    HERO_COMMAND_TABS.find((t) => t.id === activeCmdId) || HERO_COMMAND_TABS[0];
  const activeChapter =
    CHAPTER_TABS.find((c) => c.id === activeChapterId) || CHAPTER_TABS[0];
  const activeChapterCopy = copy.chapters[activeChapter.id] || copy.chapters.pulse;

  const totalSpend = summary?.totalSpend || 257219;
  const txCount = summary?.txCount || 2391;
  const monthsCount = summary?.monthsCount || 22;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(activeCmd.command);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  return (
    <div
      data-design-variant={designVariant}
      className="min-h-screen bg-white text-[#090F05] flex flex-col antialiased selection:bg-[#B2EB76] selection:text-[#090F05]"
    >
      {/* 1. Top Clay Announcement Bar (#C9753D) */}
      <div className="w-full bg-[#C9753D] text-[#090F05] px-4 py-2 text-center border-b border-[#090F05]/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.12em]">
          <span className="px-2 py-0.5 bg-[#F2DFAC] text-[#090F05] font-bold">
            v1.0.0 OPEN SOURCE
          </span>
          <span className="font-medium">
            TRACK 5–20+ CARDS · BYO-API AI AGENTS · $0 PRIVATE CLOUD
          </span>
          <button
            type="button"
            onClick={() => onLaunchDemo('pulse')}
            className="inline-flex items-center gap-0.5 font-bold underline underline-offset-4 hover:opacity-75 cursor-pointer"
          >
            <span>TRY INTERACTIVE DEMO</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Sticky Editorial Header (#FFFFFF) */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#D8E5CA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-extrabold tracking-tight text-[#090F05] text-xl font-sans">
              FUNDTRACK&apos;
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-mono text-[#090F05]/80">
            <a href="#connections" className="hover:text-[#3F7308] transition-colors">
              Connections
            </a>
            <a href="#features" className="hover:text-[#3F7308] transition-colors">
              Pillars
            </a>
            <a href="#onboarding" className="hover:text-[#3F7308] transition-colors">
              Onboarding
            </a>
            <a href="#preview" className="hover:text-[#3F7308] transition-colors">
              Preview
            </a>
            <a href="#security" className="hover:text-[#3F7308] transition-colors">
              Security
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#3F7308] transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Docs</span>
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {/* Design Variant A / B / C Switcher */}
            {onSelectDesign && (
              <div
                className="hidden sm:flex items-center p-0.5 bg-[#F4FAED] border border-[#D8E5CA] text-[11px] font-mono"
                role="group"
                aria-label="Hero layout variant"
              >
                {[
                  { id: 'a', label: 'A · Split' },
                  { id: 'b', label: 'B · Bento' },
                  { id: 'c', label: 'C · Editorial' },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectDesign(v.id)}
                    className={`px-2 py-1 transition-all cursor-pointer whitespace-nowrap ${
                      designVariant === v.id
                        ? 'bg-[#18280E] text-[#B2EB76] font-bold'
                        : 'text-[#4A5B38] hover:text-[#090F05]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            )}

            {/* Dev Mode vs Like I'm 5 Switcher */}
            {onChangeCopyTone && (
              <div
                className="flex items-center p-0.5 bg-[#F4FAED] border border-[#D8E5CA] text-[11px] font-mono"
                role="group"
                aria-label="Language style toggle"
              >
                <button
                  type="button"
                  onClick={() => onChangeCopyTone('pro')}
                  className={`px-2.5 py-1 transition-all cursor-pointer whitespace-nowrap ${
                    !isEli5
                      ? 'bg-[#18280E] text-[#B2EB76] font-bold'
                      : 'text-[#4A5B38] hover:text-[#090F05]'
                  }`}
                >
                  Dev Mode
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCopyTone('eli5')}
                  className={`px-2.5 py-1 transition-all cursor-pointer whitespace-nowrap ${
                    isEli5
                      ? 'bg-[#18280E] text-[#B2EB76] font-bold'
                      : 'text-[#4A5B38] hover:text-[#090F05]'
                  }`}
                >
                  Like I&apos;m 5
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onLaunchDemo('pulse')}
              className="px-3.5 py-2 bg-[#18280E] hover:bg-[#233814] text-[#B2EB76] text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Try Demo
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 3. INSET SAGE HERO (#F4FAED on #FFFFFF with ruler ticks & playheads) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          <div className="relative bg-[#F4FAED] border border-[#D8E5CA] px-6 sm:px-14 py-14 sm:py-20 text-center overflow-hidden">
            {/* Left & Right Vertical Ruler Ticks */}
            <div
              aria-hidden="true"
              className="hidden md:flex flex-col justify-between items-start absolute left-3 top-6 bottom-6 text-[#4A5B38]/60 font-mono text-[10px] select-none"
            >
              <span>—</span>
              <span>—</span>
              <span className="text-[#090F05] font-bold">&#9656;</span>
              <span>—</span>
              <span>—</span>
            </div>
            <div
              aria-hidden="true"
              className="hidden md:flex flex-col justify-between items-end absolute right-3 top-6 bottom-6 text-[#4A5B38]/60 font-mono text-[10px] select-none"
            >
              <span>—</span>
              <span>—</span>
              <span className="text-[#090F05] font-bold">&#9666;</span>
              <span>—</span>
              <span>—</span>
            </div>

            <div className="max-w-4xl mx-auto space-y-6">
              <div className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.14em] text-[#4A5B38]">
                [{copy.eyebrow}]
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-[68px] font-semibold tracking-[-0.015em] text-[#090F05] leading-[1.05]">
                {copy.heroTitleLead}{' '}
                <span className="text-[#3F7308]">{copy.heroTitleHighlight}</span>
              </h1>

              <p className="text-base sm:text-lg text-[#090F05]/75 max-w-2xl mx-auto leading-relaxed">
                {copy.heroSubtitle}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onLaunchDemo('pulse')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#18280E] hover:bg-[#233814] text-[#B2EB76] text-xs font-mono uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                >
                  <span>{copy.ctaDemo}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSetupWizard}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-[#F0FAE6] border border-[#18280E]/25 text-[#090F05] text-xs font-mono uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                >
                  <Terminal className="w-4 h-4 text-[#3F7308]" />
                  <span>{copy.ctaSecondary}</span>
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={onOpenCsvModal}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4A5B38] hover:text-[#090F05] underline underline-offset-4 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{copy.csvTrialLink}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. TRUSTED BANK CONNECTIONS & PRICING STRIP (#FFFFFF) */}
        <section id="connections" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-[#D8E5CA]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#4A5B38]">
                [{copy.connectionsEyebrow}]
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#090F05] tracking-tight mt-1">
                {copy.connectionsHeading}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BANK_CONNECTIONS.map((conn) => (
              <div
                key={conn.id}
                className="border border-[#D8E5CA] bg-white p-6 flex flex-col justify-between gap-4 hover:border-[#18280E]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {renderConnectionMark(conn.id)}
                      <div>
                        <h3 className="text-base font-semibold text-[#090F05]">{conn.name}</h3>
                        <span className="text-xs font-mono text-[#3F7308] font-semibold">
                          {conn.priceBadge}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-[#F4FAED] border border-[#D8E5CA] text-[#4A5B38]">
                      {conn.tag}
                    </span>
                  </div>

                  <p className="text-xs text-[#090F05]/75 leading-relaxed">
                    {isEli5 ? conn.eli5Desc : conn.proDesc}
                  </p>

                  <ul className="space-y-1.5 pt-2 border-t border-[#D8E5CA]">
                    {conn.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-1.5 text-[11px] text-[#090F05]/80">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#3F7308] flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={conn.id === 'csv' ? onOpenCsvModal : onOpenSetupWizard}
                  className="w-full py-2 px-3 bg-[#F4FAED] hover:bg-[#D8E5CA]/50 border border-[#D8E5CA] text-[11px] font-mono uppercase tracking-wider font-semibold text-[#090F05] transition-colors cursor-pointer"
                >
                  {conn.id === 'csv' ? '▸ Open Statement Sandbox' : '▸ Configure in Setup Wizard'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 5. INTERACTIVE ENRICHMENT PIPELINE ON GRAPH-PAPER GRID */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div
            data-testid="enrichment-preview"
            className="border border-[#D8E5CA] p-6 sm:p-10 space-y-6"
            style={{
              backgroundImage:
                'linear-gradient(to right, #D8E5CA 1px, transparent 1px), linear-gradient(to bottom, #D8E5CA 1px, transparent 1px)',
              backgroundSize: '32px 32px',
              backgroundColor: '#FFFFFF',
            }}
          >
            <div className="bg-white/95 border border-[#D8E5CA] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#4A5B38]">
                  [LIVE ENRICHMENT &amp; BYO-API AI PIPELINE]
                </div>
                <div className="text-lg font-semibold text-[#090F05] mt-0.5">
                  Messy Multi-Card Descriptors &rarr; Structured, Verified Records
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ENRICHMENT_SAMPLES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSampleIdx(idx)}
                    className={`px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer ${
                      idx === activeSampleIdx
                        ? 'bg-[#18280E] text-[#B2EB76] border-[#18280E] font-bold'
                        : 'bg-[#F4FAED] text-[#090F05] border-[#D8E5CA] hover:border-[#18280E]'
                    }`}
                  >
                    {s.card}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left: Dark #090F05 Raw Input */}
              <div className="lg:col-span-5 bg-[#090F05] text-white p-6 space-y-3 border border-[#18280E]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#B3C5A0]">
                  <span>▸ RAW BANK PAYLOAD</span>
                  <span className="text-[#B2EB76]">UNSTRUCTURED</span>
                </div>
                <pre className="text-xs font-mono text-[#F2DFAC] whitespace-pre-wrap leading-relaxed">
{`{
  "account": "${activeSample.card}",
  "raw_descriptor": "${activeSample.raw}",
  "amount": "${activeSample.amount}"
}`}
                </pre>
              </div>

              {/* Center: Dashed Meter Connector */}
              <div className="lg:col-span-2 flex flex-col items-center justify-center bg-white/95 border border-dashed border-[#4A5B38]/40 p-4 text-center space-y-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-[#F4FAED] border border-[#D8E5CA] text-[#3F7308] font-bold">
                  [BYO API KEY]
                </span>
                <div className="text-[11px] font-mono text-[#090F05] font-semibold">
                  Gemini &middot; Claude &middot; OpenAI
                </div>
                <div className="text-[10px] font-mono text-[#4A5B38]">
                  CACHED LOCAL RULES
                </div>
              </div>

              {/* Right: Forest #18280E Verified Card */}
              <div className="lg:col-span-5 bg-[#18280E] text-white p-6 space-y-3">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#B3C5A0]">
                  <span>▸ VERIFIED RECORD</span>
                  <span className="text-[#B2EB76] font-bold">{activeSample.amount}</span>
                </div>
                <div className="text-xl font-semibold text-white">{activeSample.merchant}</div>
                <div className="text-xs font-mono text-[#D8E5CA]">{activeSample.card}</div>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono">
                  <span className="px-2.5 py-0.5 bg-[#B2EB76] text-[#090F05] font-bold">
                    {activeSample.category}
                  </span>
                  <span className="px-2.5 py-0.5 bg-white/10 text-[#F4FAED] border border-white/15">
                    {activeSample.tag}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. 8 RANKED CORE PILLARS (#01 Multi-Card -> #08 BYO-API AI) */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#D8E5CA] space-y-8">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#4A5B38]">
              [{copy.pillarsEyebrow}]
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#090F05] tracking-tight mt-1">
              {copy.pillarsHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CORE_PILLARS.slice(0, 4).map((pillar, idx) => {
              const content = isEli5 ? pillar.eli5 : pillar.pro;
              const isLead = idx === 0;
              return (
                <div
                  key={pillar.id}
                  className={`p-6 sm:p-7 space-y-3 border ${
                    isLead
                      ? 'bg-[#18280E] text-white border-[#18280E]'
                      : 'bg-[#F4FAED] text-[#090F05] border-[#D8E5CA]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider">
                    <span className={isLead ? 'text-[#B2EB76] font-bold' : 'text-[#3F7308] font-bold'}>
                      {content.badge}
                    </span>
                    <span className={isLead ? 'text-[#B3C5A0]' : 'text-[#4A5B38]'}>
                      ▸ PILLAR {pillar.rank}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold">{content.title}</h3>
                  <p className={`text-xs leading-relaxed ${isLead ? 'text-[#D8E5CA]' : 'text-[#090F05]/75'}`}>
                    {content.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CORE_PILLARS.slice(4).map((pillar) => {
              const content = isEli5 ? pillar.eli5 : pillar.pro;
              return (
                <div key={pillar.id} className="p-5 bg-white border border-[#D8E5CA] space-y-2">
                  <div className="text-[10px] font-mono uppercase text-[#3F7308] font-bold">
                    {content.badge}
                  </div>
                  <h3 className="text-sm font-semibold text-[#090F05]">{content.title}</h3>
                  <p className="text-xs text-[#090F05]/75 leading-relaxed">{content.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. AUTOMATED ONBOARDING & DEVELOPER TERMINAL (#F4FAED BAND) */}
        <section id="onboarding" className="w-full bg-[#F4FAED] border-y border-[#D8E5CA] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#4A5B38]">
                  [{copy.onboardingEyebrow}]
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#090F05] tracking-tight mt-1">
                  {copy.onboardingHeading}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenSetupWizard}
                  className="px-4 py-2.5 bg-[#18280E] text-[#B2EB76] text-xs font-mono uppercase tracking-wider font-semibold cursor-pointer"
                >
                  Open Setup Wizard
                </button>
                <button
                  type="button"
                  onClick={onOpenCsvModal}
                  className="px-4 py-2.5 bg-white border border-[#D8E5CA] text-[#090F05] text-xs font-mono uppercase tracking-wider font-semibold cursor-pointer"
                >
                  Statement Sandbox
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {SETUP_PATHS.map((path) => (
                <div
                  key={path.id}
                  className="bg-white border border-[#D8E5CA] p-6 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F4FAED] border border-[#D8E5CA] text-[#090F05]">
                        <Clock className="w-3 h-3 text-[#3F7308]" />
                        <span>Est. {path.estimatedTime}</span>
                      </span>
                      {path.recommended && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#18280E] text-[#B2EB76] uppercase text-[10px]">
                          <Star className="w-2.5 h-2.5 fill-[#B2EB76]" />
                          <span>Recommended</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[#090F05]">
                      {isEli5 ? path.eli5Title : path.proTitle}
                    </h3>
                    <p className="text-xs text-[#090F05]/75 leading-relaxed">
                      {isEli5 ? path.eli5Desc : path.proDesc}
                    </p>
                    <div className="pt-2 border-t border-[#D8E5CA] space-y-1">
                      <div className="text-[10px] font-mono uppercase text-[#4A5B38]">
                        What you need ({path.cost})
                      </div>
                      {path.needs.map((req) => (
                        <div key={req} className="flex items-start gap-1.5 text-[11px] text-[#090F05]/80">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3F7308] flex-shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Dark #090F05 Developer Command Terminal */}
            <div className="bg-[#090F05] text-white border border-[#18280E]">
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1.5">
                  {HERO_COMMAND_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveCmdId(tab.id);
                        setCopiedCmd(false);
                      }}
                      className={`px-3 py-1 text-xs font-mono cursor-pointer whitespace-nowrap ${
                        tab.id === activeCmdId
                          ? 'bg-[#B2EB76] text-[#090F05] font-bold'
                          : 'text-[#B3C5A0] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] font-mono text-[#B2EB76] hidden sm:inline">
                  {activeCmd.badge}
                </span>
              </div>
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                <div className="font-mono text-xs sm:text-sm text-[#F4FAED] overflow-x-auto no-scrollbar whitespace-nowrap">
                  <span className="text-[#B2EB76] mr-2">$</span>
                  <span>{activeCmd.command}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-xs font-mono text-white cursor-pointer flex-shrink-0"
                >
                  {copiedCmd ? <Check className="w-3.5 h-3.5 text-[#B2EB76]" /> : <Copy className="w-3.5 h-3.5 text-[#B2EB76]" />}
                  <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 8. INTERACTIVE 6-CHAPTER PREVIEW (#FFFFFF + #18280E SHOWCASE) */}
        <section id="preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#4A5B38]">
              [{copy.previewEyebrow}]
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#090F05] tracking-tight mt-1">
              {copy.previewHeading}
            </h2>
          </div>

          <div className="border border-[#D8E5CA] bg-[#18280E] text-white">
            <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {CHAPTER_TABS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChapterId(ch.id)}
                    className={`px-3 py-1.5 text-xs font-mono cursor-pointer transition-colors ${
                      ch.id === activeChapterId
                        ? 'bg-[#B2EB76] text-[#090F05] font-bold'
                        : 'text-[#D8E5CA] hover:text-white'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-mono text-[#B3C5A0]">
                {monthsCount} mos &bull; {txCount.toLocaleString('en-US')} txs &bull; $
                {Math.round(totalSpend).toLocaleString('en-US')}
              </span>
            </div>

            <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-4 bg-[#090F05] border border-white/10 p-6 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#B3C5A0]">
                  ▸ {activeChapter.statLabel}
                </div>
                <div className="text-3xl font-mono font-bold text-[#B2EB76]">
                  {activeChapter.statValue}
                </div>
                <div className="text-xs text-[#D8E5CA]">
                  Real-time reactive across all cards &amp; filters.
                </div>
              </div>
              <div className="lg:col-span-8 space-y-4">
                <h3 className="text-2xl font-semibold text-white">{activeChapterCopy.headline}</h3>
                <p className="text-sm text-[#D8E5CA] leading-relaxed">
                  {activeChapterCopy.description}
                </p>
                <button
                  type="button"
                  onClick={() => onLaunchDemo(activeChapter.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B2EB76] hover:bg-[#c5f294] text-[#090F05] text-xs font-mono uppercase tracking-wider font-bold cursor-pointer"
                >
                  <span>Open {activeChapter.label} in Live Demo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 9. SEAMLESS #18280E FOREST BOTTOM CTA, SAFETY CERTIFICATIONS & FOOTER */}
        <section id="security" className="w-full bg-[#18280E] text-white pt-16 pb-10 border-t border-[#090F05]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Bottom CTA with Ruler Ticks */}
            <div className="relative border border-white/15 px-6 sm:px-14 py-12 text-center space-y-5">
              <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#B2EB76]">
                [100% DATA SOVEREIGNTY · ZERO LOCK-IN]
              </div>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white">
                Add intelligence to every card in your wallet.
              </h2>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onLaunchDemo('pulse')}
                  className="px-6 py-3 bg-[#B2EB76] hover:bg-[#c5f294] text-[#090F05] text-xs font-mono uppercase tracking-wider font-bold cursor-pointer"
                >
                  {copy.ctaDemo}
                </button>
                <button
                  type="button"
                  onClick={onOpenSetupWizard}
                  className="px-6 py-3 bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-mono uppercase tracking-wider font-semibold cursor-pointer"
                >
                  {copy.ctaSecondary}
                </button>
              </div>
            </div>

            {/* 6 Safety Certification Logos */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[#B3C5A0]">
                <span>[AUDITED SAFETY &amp; SECURITY CERTIFICATIONS]</span>
                <span className="hidden sm:inline">CLICK ANY BADGE TO INSPECT REPORT</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {SAFETY_CERTIFICATIONS.map((cert) => (
                  <a
                    key={cert.id}
                    href={cert.href}
                    target="_blank"
                    rel="noreferrer"
                    className="p-4 bg-[#090F05]/60 border border-white/15 hover:border-[#B2EB76]/60 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderSafetyEmblem(cert.id)}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white truncate">
                            {cert.title}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#B2EB76]/15 text-[#B2EB76] border border-[#B2EB76]/30 flex-shrink-0">
                            {cert.metric}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#B3C5A0] truncate mt-0.5">
                          {cert.subtitle}
                        </div>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#B2EB76] flex-shrink-0" />
                  </a>
                ))}
              </div>
            </div>

            {/* Footer */}
            <footer className="pt-8 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B3C5A0] font-mono">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-white text-base font-sans">FUNDTRACK&apos;</span>
                <span>&bull; Open Source (MIT) &bull; Zero Telemetry</span>
              </div>
              <div className="flex items-center gap-4">
                <Bot className="w-3.5 h-3.5 text-[#B2EB76]" />
                <span>BYO-API AI Agents &bull; Plaid &bull; SimpleFIN</span>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
