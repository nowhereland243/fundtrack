import React from 'react';
import { X, ArrowLeft, Puzzle, ShieldCheck, Layers } from 'lucide-react';
import { useModalBackClose } from '../utils/useModalBackClose';
import { BUILTIN_PLUGINS } from '../plugins/pluginHost';
import { OPTIONAL_MODULES } from '../modules/registry';

export function PluginsModal({
  isOpen,
  onClose,
  enabledPlugins = {},
  onTogglePlugin,
  enabledModules = {},
  onToggleModule,
}) {
  useModalBackClose(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-2 sm:p-4">
      <div className="relative w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-[28px] border border-white/15 bg-[#0B180E]/98 shadow-2xl overflow-hidden">
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-white/10 bg-[#0B180E]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-emerald-100 cursor-pointer flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-lime-400" />
              <span>Back</span>
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate flex items-center gap-2">
                <Puzzle className="w-4 h-4 text-lime-400 flex-shrink-0" />
                <span>Modules &amp; Plugins</span>
              </h2>
              <p className="text-[11px] text-emerald-200/60 truncate">
                Toggle optional Story chapters and sandboxed read-only plugins
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Modules and Plugins"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-200 hover:text-white cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Built-in Opt-In Plugins (SDK v3.0) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-lime-300">
                Opt-In Analytical Plugins (@fundtrack/plugin-sdk)
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-200/70">
                <ShieldCheck className="w-3.5 h-3.5 text-lime-400" />
                Read-Only Sandbox
              </span>
            </div>

            <div className="space-y-2.5">
              {BUILTIN_PLUGINS.map((plugin) => {
                const m = plugin.manifest;
                const active = Boolean(enabledPlugins[m.id]);
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border p-4 transition-all ${
                      active
                        ? 'border-lime-400/40 bg-[#132516]/85'
                        : 'border-white/10 bg-black/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">{m.name}</span>
                          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono uppercase text-emerald-200">
                            {m.chapter}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-200/50">v{m.version}</span>
                        </div>
                        <p className="text-xs text-emerald-200/75 mt-1">{m.description}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          {m.permissions.map((perm) => (
                            <span
                              key={perm}
                              className="px-2 py-0.5 rounded-md bg-black/35 border border-white/10 text-[10px] font-mono text-emerald-300"
                            >
                              {perm}
                            </span>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePlugin && onTogglePlugin(m.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex-shrink-0 ${
                          active
                            ? 'bg-lime-400 text-neutral-950'
                            : 'bg-white/10 hover:bg-white/15 text-emerald-100 border border-white/10'
                        }`}
                      >
                        {active ? 'Enabled' : 'Enable'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Internal Optional Modules (Phase 11) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-emerald-300" />
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-200/80">
                Core Chapter Modules
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {OPTIONAL_MODULES.map((mod) => {
                const enabled = enabledModules[mod.id] !== false;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onToggleModule && onToggleModule(mod.id)}
                    className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                      enabled
                        ? 'border-emerald-400/30 bg-emerald-950/40'
                        : 'border-white/10 bg-black/25 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{mod.title}</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          enabled ? 'bg-lime-400/20 text-lime-300' : 'bg-white/10 text-emerald-200/60'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-200/65 mt-1">{mod.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="flex-shrink-0 flex items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4 border-t border-white/10 bg-black/25">
          <span className="text-[11px] font-mono text-emerald-200/60">
            Preferences are stored locally in your browser.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-xs font-bold text-neutral-950 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
