/**
 * Tauri 2 Desktop IPC Bridge.
 * Automatically detects when FundTrack is running inside the native Tauri shell
 * and falls back cleanly to browser/HTTP mode on the web.
 */

export function isDesktopApp() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.__TAURI_INTERNALS__ || window.__TAURI__)
  );
}

export async function invokeDesktopCommand(command, args = {}) {
  if (!isDesktopApp()) {
    return null;
  }
  const tauriCore = window.__TAURI_INTERNALS__ || window.__TAURI__?.core;
  if (!tauriCore || typeof tauriCore.invoke !== 'function') {
    return null;
  }
  return tauriCore.invoke(command, args);
}

export async function getDesktopRuntimeInfo() {
  if (!isDesktopApp()) {
    return { desktop: false, platform: 'web' };
  }
  try {
    const info = await invokeDesktopCommand('get_app_info');
    return { desktop: true, ...(info || {}) };
  } catch {
    return { desktop: true, platform: 'unknown' };
  }
}
