/**
 * Helpers for digital (downloadable) products. Used by the server and the
 * pages, so nothing here touches the database.
 */

export type ProductKind = "physical" | "digital";

/** Downloads each buyer gets per order line (Figma page 6) */
export const MAX_DOWNLOADS = 5;

/** Largest file the private bucket accepts (Supabase free plan) */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function isDigital(product: { kind?: string | null } | null | undefined): boolean {
  return product?.kind === "digital";
}

export interface GrantCounts {
  downloads_used: number;
  max_downloads: number;
}

export type GrantState = "live" | "used_up" | "revoked";

export function downloadsLeft(grant: GrantCounts): number {
  return Math.max(0, grant.max_downloads - grant.downloads_used);
}

export function grantState(grant: GrantCounts & { revoked_at: string | null }): GrantState {
  if (grant.revoked_at) return "revoked";
  return downloadsLeft(grant) > 0 ? "live" : "used_up";
}

/** s•••l@example.com: enough for the buyer to recognise, not to copy */
export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at < 1) return "";
  const name = email.slice(0, at);
  const domain = email.slice(at);
  if (name.length === 1) return name + domain;
  if (name.length === 2) return `${name[0]}•${domain}`;
  return `${name[0]}•••${name[name.length - 1]}${domain}`;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Lower-case letters, digits, dashes and one extension; never a path */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).filter((part) => part && part !== "." && part !== "..").join("-");
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const cleanStem = stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (!cleanStem) return ext ? `file.${ext}` : "file";
  return ext ? `${cleanStem}.${ext}` : cleanStem;
}
