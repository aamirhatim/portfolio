import { useCallback, useSyncExternalStore } from "react";

export type ColorSchemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "ds-color-scheme";
const listeners = new Set<() => void>();
let storageListenerAttached = false;

function readStoredPreference(): ColorSchemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return "system";
}

function applyMetaColorScheme(mode: ColorSchemePreference): void {
  if (typeof document === "undefined") return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) return;
  meta.setAttribute("content", mode === "light" || mode === "dark" ? mode : "light dark");
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY) return;
  const next = readStoredPreference();
  applyMetaColorScheme(next);
  notifyListeners();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    storageListenerAttached = true;
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined" && listeners.size === 0 && storageListenerAttached) {
      window.removeEventListener("storage", handleStorageEvent);
      storageListenerAttached = false;
    }
  };
}

function getSnapshot(): ColorSchemePreference {
  return readStoredPreference();
}

function getServerSnapshot(): ColorSchemePreference {
  return "system";
}

/**
 * Updates `<meta name="color-scheme">`, persists preference under `ds-color-scheme`,
 * and notifies all mounted subscribers in the current tab.
 */
export function setColorSchemePreference(mode: ColorSchemePreference): void {
  applyMetaColorScheme(mode);
  if (typeof window !== "undefined") {
    try {
      if (mode === "light" || mode === "dark") {
        window.localStorage.setItem(STORAGE_KEY, mode);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }
  notifyListeners();
}

/**
 * Shared light / dark / system color-scheme hook backed by `useSyncExternalStore`.
 * Keeps desktop toggle, mobile nav modal, and cross-tab storage updates synchronized.
 */
export function useColorScheme(): readonly [
  ColorSchemePreference,
  (mode: ColorSchemePreference) => void,
] {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setMode = useCallback((next: ColorSchemePreference) => {
    setColorSchemePreference(next);
  }, []);
  return [mode, setMode] as const;
}
