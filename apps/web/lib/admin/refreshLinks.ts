import { supaClient } from "../../supa-client";

// Asks the server to rebuild /links now (see pages/api/admin/refresh-links.ts).
// Best effort: if it fails, the page still refreshes within the hour.
export async function refreshLinksPage(): Promise<void> {
  try {
    const { data } = await supaClient.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch("/api/admin/refresh-links", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
  } catch (error) {
    console.error("links page refresh failed", error);
  }
}
