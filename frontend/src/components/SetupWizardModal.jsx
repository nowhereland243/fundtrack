import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Terminal,
  Cloud,
  FileSpreadsheet,
  Bot,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Clock,
  CheckCircle2,
  Star,
} from 'lucide-react';
import {
  BEGINNER_START_GUIDES,
  LAZY_MODE_PROMPTS,
  DEPLOY_GUIDE_URL,
  MCP_GUIDE_URL,
  buildMcpConfigJson,
} from '../data/onboardingConfig';
import { useModalBackClose } from '../utils/useModalBackClose';

export function SetupWizardModal({
  isOpen,
  onClose,
  onOpenCsvModal,
  copyTone = 'pro',
  onChangeCopyTone,
}) {
  const [activeSection, setActiveSection] = useState('paths'); // 'paths' | 'mcp'
  const [guideTrack, setGuideTrack] = useState('cloud'); // 'cloud' | 'laptop'
  const [guideStep, setGuideStep] = useState(1); // 1 | 2 | 3
  const [checkedItems, setCheckedItems] = useState({});
  const [selectedPromptId, setSelectedPromptId] = useState('cloudflare');
  const [copiedKey, setCopiedKey] = useState('');

  // MCP Config Generator state
  const [mcpClient, setMcpClient] = useState('claude-stdio');
  const [privacyMode, setPrivacyMode] = useState('privacy_first');
  const [repoPath, setRepoPath] = useState('/path/to/fundtrack');
  const [remoteUrl, setRemoteUrl] = useState('https://your-fundtrack.example.com/mcp');

  useModalBackClose(isOpen, onClose);

  if (!isOpen) return null;

  const isEli5 = copyTone === 'eli5' || copyTone === 'genz';

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  const activeGuide = BEGINNER_START_GUIDES[guideTrack] || BEGINNER_START_GUIDES.cloud;
  const availablePrompts =
    guideTrack === 'laptop'
      ? LAZY_MODE_PROMPTS.filter((p) => p.id === 'docker')
      : LAZY_MODE_PROMPTS.filter((p) => p.id !== 'docker');
  const activePrompt =
    availablePrompts.find((p) => p.id === selectedPromptId) || availablePrompts[0] || LAZY_MODE_PROMPTS[0];

  const toggleChecked = (id) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const readyCount = activeGuide.checklist.filter((item) => checkedItems[item.id]).length;

  const mcpJson = buildMcpConfigJson({
    client: mcpClient,
    privacyMode,
    repoPath,
    remoteUrl,
  });

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
    >
      <div className="relative w-full max-w-4xl max-h-[92dvh] rounded-[24px] sm:rounded-[28px] border border-white/15 bg-[#0D1A10]/95 shadow-2xl backdrop-blur-2xl overflow-hidden flex flex-col">
        {/* Pinned Header */}
        <div className="flex-shrink-0 flex items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-lime-400" />
                <span>Back</span>
              </button>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-[10px] sm:text-[11px] font-mono text-lime-300 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                <span>{isEli5 ? 'Easy Setup Guide' : 'Zero-Friction Setup Wizard'}</span>
              </div>
              {onChangeCopyTone && (
                <div className="inline-flex items-center p-0.5 rounded-xl bg-white/5 border border-white/15 text-[10px] font-semibold flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeCopyTone('pro')}
                    className={`px-2 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                      !isEli5 ? 'bg-lime-400 text-neutral-950 font-bold' : 'text-emerald-200/70'
                    }`}
                  >
                    Dev Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCopyTone('eli5')}
                    className={`px-2 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                      isEli5 ? 'bg-lime-400 text-neutral-950 font-bold' : 'text-emerald-200/70'
                    }`}
                  >
                    Like I&apos;m 5
                  </button>
                </div>
              )}
            </div>
            <h2 id="setup-wizard-title" className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {isEli5 ? 'How to Start (Step-by-Step)' : 'How to Start With FundTrack'}
            </h2>
            <p className="text-[11px] sm:text-xs text-emerald-200/70 mt-0.5">
              {isEli5
                ? 'Just follow 3 tiny steps: check off what to grab, paste 1 prompt, and link your cards.'
                : 'Follow 3 simple steps: collect free prerequisites, paste 1 AI prompt, and link your cards.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup wizard"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200/80 hover:text-white transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pinned Section Switcher */}
        <div className="flex-shrink-0 px-4 sm:px-6 pt-3 flex items-center flex-nowrap overflow-x-auto no-scrollbar gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveSection('paths')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeSection === 'paths'
                ? 'bg-lime-400 text-neutral-950'
                : 'bg-white/5 text-emerald-100/80 hover:bg-white/10 border border-white/10'
            }`}
          >
            Step-by-Step Guide
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('mcp')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeSection === 'mcp'
                ? 'bg-lime-400 text-neutral-950'
                : 'bg-white/5 text-emerald-100/80 hover:bg-white/10 border border-white/10'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Claude / ChatGPT MCP Config</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 p-4 sm:p-6 space-y-6 overflow-y-auto overscroll-contain">
          {activeSection === 'paths' ? (
            <div className="space-y-5">
              {/* Track Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/30 border border-white/10">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setGuideTrack('cloud');
                      setSelectedPromptId('cloudflare');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      guideTrack === 'cloud'
                        ? 'bg-lime-400 text-neutral-950 font-bold'
                        : 'bg-white/5 text-emerald-100/80 hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Free 24/7 Cloud</span>
                    <span className="text-[10px] opacity-80">(Recommended)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuideTrack('laptop');
                      setSelectedPromptId('docker');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      guideTrack === 'laptop'
                        ? 'bg-lime-400 text-neutral-950 font-bold'
                        : 'bg-white/5 text-emerald-100/80 hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Run on My Laptop</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCsvModal();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-lime-300 hover:text-lime-200 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Or just test 10s in browser →</span>
                </button>
              </div>

              {/* 3-Step Visual Progress Bar */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { num: 1, label: '1. What to Collect' },
                  { num: 2, label: '2. Copy AI Prompt' },
                  { num: 3, label: '3. Connect & Done' },
                ].map((s) => {
                  const active = guideStep === s.num;
                  const done = guideStep > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setGuideStep(s.num)}
                      className={`px-3 py-2.5 rounded-xl text-left text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                          : done
                          ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-200'
                          : 'bg-white/[0.03] border-white/10 text-emerald-200/60 hover:text-white'
                      }`}
                    >
                      <div className="truncate">{s.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* Step 1: Interactive Checklist */}
              {guideStep === 1 && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Grab these first ({activeGuide.badge})
                      </h3>
                      <p className="text-xs text-emerald-200/70 mt-0.5">{activeGuide.summary}</p>
                    </div>
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-lime-300 self-start sm:self-auto">
                      {readyCount} / {activeGuide.checklist.length} checked
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {activeGuide.checklist.map((item) => {
                      const checked = Boolean(checkedItems[item.id]);
                      return (
                        <div
                          key={item.id}
                          className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            checked
                              ? 'bg-[#132516]/80 border-lime-400/40'
                              : 'bg-black/25 border-white/10 hover:border-white/20'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleChecked(item.id)}
                            className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                          >
                            <span
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${
                                checked
                                  ? 'bg-lime-400 border-lime-400 text-neutral-950'
                                  : 'bg-white/5 border-white/25 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-sm font-bold ${
                                    checked ? 'text-lime-200 line-through' : 'text-white'
                                  }`}
                                >
                                  {item.title}
                                </span>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-emerald-200/80">
                                  {item.cost}
                                </span>
                              </div>
                              <p className="text-xs text-emerald-200/70 leading-relaxed">{item.why}</p>
                            </div>
                          </button>

                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-lime-300 whitespace-nowrap self-start sm:self-center flex-shrink-0"
                          >
                            <span>{item.urlLabel}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 2: Copy 1 Magic Prompt (Zero Coding) */}
              {guideStep === 2 && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Paste this 1 prompt into an AI coding app — zero coding!
                      </h3>
                      <p className="text-xs text-emerald-200/70 mt-0.5">
                        Open Claude Code, Cursor, or Antigravity, paste this prompt, and press Enter.
                        Human step: {activePrompt.humanStep}.
                      </p>
                    </div>
                    {availablePrompts.length > 1 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {availablePrompts.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedPromptId(item.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                              activePrompt.id === item.id
                                ? 'bg-lime-400 text-neutral-950 font-bold'
                                : 'bg-white/5 text-emerald-200/80 hover:bg-white/10 border border-white/10'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative rounded-2xl bg-black/60 border border-white/15 p-4">
                    <pre className="text-[11px] font-mono text-emerald-100/90 whitespace-pre-wrap leading-relaxed max-h-52 overflow-y-auto pr-28">
                      {activePrompt.prompt}
                    </pre>
                    <button
                      type="button"
                      onClick={() => handleCopy(`prompt-${activePrompt.id}`, activePrompt.prompt)}
                      className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer shadow-lg"
                    >
                      {copiedKey === `prompt-${activePrompt.id}` ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Magic Prompt</span>
                        </>
                      )}
                    </button>
                  </div>

                  <details className="rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-xs text-emerald-200/75">
                    <summary className="cursor-pointer font-semibold text-white">
                      Prefer typing terminal commands yourself? (Optional)
                    </summary>
                    <div className="mt-2.5 space-y-2">
                      <code className="block p-2.5 rounded-lg bg-black/50 border border-white/10 font-mono text-[11px] text-lime-300 overflow-x-auto">
                        git clone https://github.com/nowhereland243/fundtrack.git &amp;&amp; cd fundtrack &amp;&amp; docker compose up --build
                      </code>
                      <a
                        href={DEPLOY_GUIDE_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-lime-300 hover:text-lime-200 underline underline-offset-4"
                      >
                        <span>Read full self-hosting guide</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </details>
                </div>
              )}

              {/* Step 3: Connect & Done */}
              {guideStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Almost done! Hook up your cards in 60 seconds:
                    </h3>
                    <p className="text-xs text-emerald-200/70 mt-0.5">
                      Once your AI finishes Step 2, do these 3 quick things and you are set for life.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {activeGuide.finishSteps.map((fs) => (
                      <div
                        key={fs.num}
                        className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2"
                      >
                        <div className="text-xs font-mono font-bold text-lime-400">STEP {fs.num}</div>
                        <h4 className="text-sm font-bold text-white">{fs.title}</h4>
                        <p className="text-xs text-emerald-200/75 leading-relaxed">{fs.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stepper Footer Navigation */}
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setGuideStep((s) => Math.max(1, s - 1))}
                  disabled={guideStep === 1}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                {guideStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setGuideStep((s) => Math.min(3, s + 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Done — Close Guide</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Claude / ChatGPT MCP Config Generator */
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/70">
                    Target AI Client
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMcpClient('claude-stdio')}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        mcpClient === 'claude-stdio'
                          ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                          : 'bg-white/5 border-white/10 text-emerald-100/80 hover:bg-white/10'
                      }`}
                    >
                      Claude Desktop (stdio)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMcpClient('remote-http')}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        mcpClient === 'remote-http'
                          ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                          : 'bg-white/5 border-white/10 text-emerald-100/80 hover:bg-white/10'
                      }`}
                    >
                      Claude / ChatGPT (HTTP)
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-emerald-200/70">
                    Privacy Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPrivacyMode('privacy_first')}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        privacyMode === 'privacy_first'
                          ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                          : 'bg-white/5 border-white/10 text-emerald-100/80 hover:bg-white/10'
                      }`}
                    >
                      privacy_first (Default)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrivacyMode('forensic')}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        privacyMode === 'forensic'
                          ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                          : 'bg-white/5 border-white/10 text-emerald-100/80 hover:bg-white/10'
                      }`}
                    >
                      forensic (Local Full)
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-emerald-200/70 mb-1.5">
                  {mcpClient === 'claude-stdio'
                    ? 'Local FundTrack Repository Path'
                    : 'Remote HTTPS MCP Endpoint'}
                </label>
                <input
                  type="text"
                  value={mcpClient === 'claude-stdio' ? repoPath : remoteUrl}
                  onChange={(e) =>
                    mcpClient === 'claude-stdio'
                      ? setRepoPath(e.target.value)
                      : setRemoteUrl(e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-lime-400/60"
                />
              </div>

              <div className="relative rounded-2xl bg-black/60 border border-white/15 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-lime-400" />
                    <span>
                      {mcpClient === 'claude-stdio'
                        ? 'claude_desktop_config.json'
                        : 'Streamable HTTP MCP Connector'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('mcp-json', mcpJson)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-[11px] font-bold text-neutral-950 transition-all cursor-pointer"
                  >
                    {copiedKey === 'mcp-json' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied JSON</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-emerald-100/90 overflow-x-auto leading-relaxed">
                  {mcpJson}
                </pre>
              </div>

              <div className="flex items-center justify-between text-xs text-emerald-200/70">
                <span>
                  Writes are disabled unless <code className="text-lime-300">FUNDTRACK_MCP_ALLOW_WRITES=true</code>.
                </span>
                <a
                  href={MCP_GUIDE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-lime-300 hover:text-lime-200 font-medium"
                >
                  <span>MCP Docs</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
