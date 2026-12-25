import { supaClient } from "../supa-client";

// Page views and link clicks (see pages/api/views/event.ts)

// Kept in memory only: storing it on the visitor's device would need consent
const sent = new Set<string>();

async function authHeader(): Promise<Record<string, string>> {
  try {
    const {
      data: { session },
    } = await supaClient.auth.getSession();
    return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
  } catch {
    return {};
  }
}

/** Sends an event once until the page is reloaded; the server de-duplicates per day anyway */
async function send(page: string, linkId?: string): Promise<void> {
  const key = `${page}:${linkId ?? ""}`;
  if (sent.has(key)) return;

  try {
    // keepalive lets a click still be sent while the browser leaves the page
    await fetch("/api/views/event", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", ...(await authHeader()) },
      body: JSON.stringify(linkId ? { page, linkId } : { page }),
    });
    sent.add(key);
  } catch {
    // Tracking must never break the page
  }
}

export function recordPageView(page: string): void {
  void send(page);
}

export function recordLinkClick(page: string, linkId: string): void {
  void send(page, linkId);
}
