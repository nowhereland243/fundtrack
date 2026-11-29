export const FUNDTRACK_THEMES = [
  {
    id: 'obsidian',
    name: 'Pure Obsidian',
    subtitle: 'True OLED black & platinum contrast',
    swatches: ['#000000', '#0D0D10', '#E2E8F0'],
  },
  {
    id: 'forest',
    name: 'Forest Emerald',
    subtitle: 'Signature dark pine & electric lime',
    swatches: ['#0B180E', '#132516', '#A3E635'],
  },
  {
    id: 'starry',
    name: 'Starry Night Blue',
    subtitle: 'Deep midnight sapphire & starlight cyan',
    swatches: ['#070D1F', '#0F1B38', '#38BDF8'],
  },
  {
    id: 'champagne',
    name: 'Champagne Noir',
    subtitle: 'Private-bank graphite & warm gold',
    swatches: ['#0E0F12', '#171920', '#E5B869'],
  },
];

const THEME_STORAGE_KEY = 'fundtrack_theme_v2';

export function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && FUNDTRACK_THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return 'obsidian';
}

export function applyTheme(themeId) {
  const valid = FUNDTRACK_THEMES.some((t) => t.id === themeId) ? themeId : 'obsidian';
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = valid;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, valid);
  } catch {
    // Ignore storage access errors.
  }
  return valid;
}
