import { useSyncExternalStore } from "react";

// The visitor's privacy choice. Kept in localStorage, and only written when
// they press a button: no entry means "not asked yet", so nothing optional
// may load. Optional things ask useConsent() first.

export const CONSENT_KEY = "consent";
/** Raise this when a new category is added, so everyone is asked again */
export const CONSENT_VERSION = 1;
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export interface Consent {
  /** Content from other companies: Giphy, Spotify */
  media: boolean;
}

/** The saved choice, or null when there is none, it is old, or it is unreadable. */
export function parseConsent(raw: string | null, now: number): Consent | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== CONSENT_VERSION || typeof saved.media !== "boolean") return null;
    if (typeof saved.at !== "number" || saved.at > now || now - saved.at > MAX_AGE_MS) return null;
    return { media: saved.media };
  } catch {
    return null;
  }
}

export function serializeConsent(consent: Consent, now: number): string {
  return JSON.stringify({ version: CONSENT_VERSION, media: consent.media === true, at: now });
}

const listeners = new Set<() => void>();
let current: Consent | null = null;
let loaded = false;

function getSnapshot(): Consent | null {
  if (!loaded) {
    loaded = true;
    try {
      current = parseConsent(localStorage.getItem(CONSENT_KEY), Date.now());
    } catch {
      current = null; // Storage blocked: ask, and keep the answer for this visit
    }
  }
  return current;
}

function subscribe(listener: () => void): () => void {
  // A choice made in another tab counts here too
  const onStorage = (event: StorageEvent) => {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    loaded = false;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveConsent(consent: Consent): void {
  current = { media: consent.media };
  loaded = true;
  try {
    localStorage.setItem(CONSENT_KEY, serializeConsent(current, Date.now()));
  } catch {
    // Storage blocked: the choice holds until the page is closed
  }
  listeners.forEach((listener) => listener());
}

/** The visitor's choice; null on the server and until they have chosen. */
export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/** Removes what earlier versions of the site stored without a real choice. */
export function removeOldConsentData(): void {
  try {
    localStorage.removeItem("cookie_consent");
  } catch {
    // ignore
  }
  document.cookie = "personalization_prefs=; Max-Age=0; path=/";
}
