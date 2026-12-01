import { useEffect, useState, useSyncExternalStore } from 'react';

export type ThemePref = 'system' | 'light' | 'dark';
const THEME_KEY = 'mindrail-theme';

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(pref: ThemePref) {
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#10151f' : '#f6f1e7');
}

const themeListeners = new Set<() => void>();
let themePref: ThemePref | null = null;
let mediaBound = false;

function setThemePref(pref: ThemePref) {
  themePref = pref;
  applyTheme(pref);
  try {
    if (pref === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* theme just won't persist */
  }
  themeListeners.forEach((l) => l());
}

function subscribeTheme(l: () => void) {
  themeListeners.add(l);
  if (!mediaBound && window.matchMedia) {
    mediaBound = true;
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if ((themePref ?? readThemePref()) === 'system') {
        applyTheme('system');
        themeListeners.forEach((fn) => fn());
      }
    });
  }
  return () => themeListeners.delete(l);
}

/** One theme state for the whole app (sidebar, top bar and Settings stay in sync). */
export function useTheme() {
  const pref = useSyncExternalStore(subscribeTheme, () => themePref ?? (themePref = readThemePref()));
  const isDark = pref === 'dark' || (pref === 'system' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  return { pref, isDark, setPref: setThemePref };
}

export function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · MINDRAIL` : 'MINDRAIL: your daily technical newspaper';
  }, [title]);
}
