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
  Clock,
  CheckCircle2,
  Star,
} from 'lucide-react';
import {
  SETUP_PATHS,
  LAZY_MODE_PROMPTS,
  DEPLOY_GUIDE_URL,
  MCP_GUIDE_URL,
  buildMcpConfigJson,
} from '../data/onboardingConfig';

export function SetupWizardModal({
  isOpen,
  onClose,
  onOpenCsvModal,
  copyTone = 'pro',
  onChangeCopyTone,
}) {
  const [activeSection, setActiveSection] = useState('paths'); // 'paths' | 'mcp'
  const [selectedPromptId, setSelectedPromptId] = useState('cloudflare');
  const [copiedKey, setCopiedKey] = useState('');

  // MCP Config Generator state
  const [mcpClient, setMcpClient] = useState('claude-stdio');
  const [privacyMode, setPrivacyMode] = useState('privacy_first');
  const [repoPath, setRepoPath] = useState('/path/to/fundtrack');
  const [remoteUrl, setRemoteUrl] = useState('https://your-fundtrack.example.com/mcp');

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

  const activePrompt =
    LAZY_MODE_PROMPTS.find((p) => p.id === selectedPromptId) || LAZY_MODE_PROMPTS[0];

  const mcpJson = buildMcpConfigJson({
    client: mcpClient,
    privacyMode,
    repoPath,
    remoteUrl,
  });

  const pathIcons = {
    cloud: Cloud,
    docker: Terminal,
    sandbox: FileSpreadsheet,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
    >
      <div className="relative w-full max-w-4xl rounded-[28px] border border-white/15 bg-[#0D1A10]/95 shadow-2xl backdrop-blur-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-[11px] font-mono text-lime-300">
                <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                <span>{isEli5 ? 'Easy Setup Guide' : 'Zero-Friction Setup Wizard'}</span>
              </div>
              {onChangeCopyTone && (
                <div className="inline-flex items-center p-0.5 rounded-xl bg-white/5 border border-white/15 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onChangeCopyTone('pro')}
                    className={`px-2 py-1 rounded-lg cursor-pointer ${
                      !isEli5 ? 'bg-lime-400 text-neutral-950 font-bold' : 'text-emerald-200/70'
                    }`}
                  >
                    Dev Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCopyTone('eli5')}
                    className={`px-2 py-1 rounded-lg cursor-pointer ${
                      isEli5 ? 'bg-lime-400 text-neutral-950 font-bold' : 'text-emerald-200/70'
                    }`}
                  >
                    Like I&apos;m 5
                  </button>
                </div>
              )}
            </div>
            <h2 id="setup-wizard-title" className="text-xl font-bold text-white tracking-tight">
              {isEli5 ? 'Pick How You Want to Run FundTrack' : 'Get Started With FundTrack'}
            </h2>
            <p className="text-xs text-emerald-200/70 mt-1">
              {isEli5
                ? '100% of your data stays yours. Check how long each option takes and what you need below.'
                : '100% data sovereignty. Compare estimated setup time, prerequisites, or generate your Claude / ChatGPT MCP config.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup wizard"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Switcher */}
        <div className="px-6 pt-4 flex items-center gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveSection('paths')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeSection === 'paths'
                ? 'bg-lime-400 text-neutral-950'
                : 'bg-white/5 text-emerald-100/80 hover:bg-white/10 border border-white/10'
            }`}
          >
            3 Quickstart Paths
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('mcp')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeSection === 'mcp'
                ? 'bg-lime-400 text-neutral-950'
                : 'bg-white/5 text-emerald-100/80 hover:bg-white/10 border border-white/10'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Claude / ChatGPT MCP Config</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {activeSection === 'paths' ? (
            <>
              {/* 3 Path Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {SETUP_PATHS.map((path) => {
                  const Icon = pathIcons[path.id] || Terminal;
                  return (
                    <div
                      key={path.id}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                        path.recommended
                          ? 'border-lime-400/35 bg-[#132516]/80'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="p-2 rounded-xl bg-lime-400/15 border border-lime-400/30 text-lime-400">
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-emerald-200 border border-white/15">
                              <Clock className="w-2.5 h-2.5 text-lime-400" />
                              <span>Est. {path.estimatedTime}</span>
                            </span>
                            {path.recommended && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/30">
                                <Star className="w-2.5 h-2.5 fill-lime-400 text-lime-400" />
                                <span>Recommended</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-white">
                            {isEli5 ? path.eli5Title : path.proTitle}
                          </h3>
                          <p className="text-xs text-emerald-200/70 mt-1.5 leading-relaxed">
                            {isEli5 ? path.eli5Desc : path.proDesc}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-white/10 space-y-1.5">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300/80">
                            What you need ({path.cost})
                          </div>
                          <ul className="space-y-1">
                            {path.needs.map((req) => (
                              <li
                                key={req}
                                className="flex items-start gap-1.5 text-[11px] text-emerald-100/85"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-lime-400 flex-shrink-0 mt-0.5" />
                                <span>{req}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {path.id === 'sandbox' && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenCsvModal();
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all cursor-pointer"
                        >
                          <span>Open Statement Sandbox</span>
                          <ArrowRight className="w-3.5 h-3.5 text-lime-400" />
                        </button>
                      )}

                      {path.id === 'cloud' && (
                        <a
                          href={DEPLOY_GUIDE_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 transition-all"
                        >
                          <span>Open Cloud Guide</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {path.id === 'docker' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              'docker-cmd',
                              'git clone https://github.com/nowhereland243/fundtrack.git && cd fundtrack && cp .env.example .env && docker compose up --build'
                            )
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all cursor-pointer"
                        >
                          {copiedKey === 'docker-cmd' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-lime-400" />
                              <span>Copied Docker Command</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-lime-400" />
                              <span>Copy Docker Quickstart</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Lazy Mode AI Agent 1-Click Deploy Prompt */}
              <div className="rounded-2xl border border-white/15 bg-black/30 p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        Lazy Mode: AI Agent 1-Click Deploy Prompt
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/30">
                        Claude Code / Cursor / Antigravity
                      </span>
                    </div>
                    <p className="text-xs text-emerald-200/60 mt-0.5">
                      Human step: {activePrompt.humanStep}. Paste this prompt into your coding agent to automate the rest.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {LAZY_MODE_PROMPTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedPromptId(item.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                          selectedPromptId === item.id
                            ? 'bg-lime-400 text-neutral-950 font-bold'
                            : 'bg-white/5 text-emerald-200/80 hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative rounded-xl bg-black/60 border border-white/10 p-4">
                  <pre className="text-[11px] font-mono text-emerald-100/90 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto pr-20">
                    {activePrompt.prompt}
                  </pre>
                  <button
                    type="button"
                    onClick={() => handleCopy(`prompt-${activePrompt.id}`, activePrompt.prompt)}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-[11px] font-bold text-neutral-950 transition-all cursor-pointer"
                  >
                    {copiedKey === `prompt-${activePrompt.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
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
