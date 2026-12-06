import { useSyncExternalStore } from "react";

/**
 * Lightweight interface preferences, kept in localStorage.
 * Learning data (progress, words, history) lives in IndexedDB instead.
 */
export interface Settings {
  theme: "light" | "dark" | "system";
  readingSize: number; // rem
  ttsRate: number; // 0.5 – 1.5
  voiceURI: string; // "" = automatic Italian voice
  autoplayAudio: boolean;
  aiEnabled: boolean;
  aiEndpoint: string; // "" = same origin /api (dev proxy) or VITE_AI_ENDPOINT
  aiToken: string; // personal passphrase for the Worker (not the Anthropic key)
  aiDailyLimit: number; // client-side cap on AI requests per day
  showTranslationsInChat: boolean;
}

const KEY = "italiano.settings.v1";

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  readingSize: 1.25,
  ttsRate: 0.9,
  voiceURI: "",
  autoplayAudio: false,
  aiEnabled: true,
  aiEndpoint: "",
  aiToken: "",
  aiDailyLimit: 60,
  showTranslationsInChat: false,
};

let current: Settings = load();
const listeners = new Set<() => void>();

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function getSettings(): Settings {
  return current;
}

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage full or disabled — keep in memory */
  }
  applyTheme();
  listeners.forEach((l) => l());
}

export function replaceSettings(s: Partial<Settings>): void {
  current = { ...DEFAULT_SETTINGS, ...s };
  updateSettings({});
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}

export function applyTheme(): void {
  if (typeof document === "undefined") return;
  const dark =
    current.theme === "dark" ||
    (current.theme === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", !!dark);
  document.documentElement.style.setProperty("--reading-size", `${current.readingSize}rem`);
}

// ---- "Continue where I left off" ----
const LAST_KEY = "italiano.last.v1";
export interface LastLocation {
  path: string;
  label: string;
  ts: number;
}
export function setLastLocation(loc: LastLocation): void {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(loc));
  } catch {
    /* ignore */
  }
}
export function getLastLocation(): LastLocation | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
