import { createHash, randomBytes } from "node:crypto";

// Server only: node:crypto is not bundled for the browser

/** The secret in a download link: 32 random bytes, URL-safe */
export function newDownloadToken(): string {
  return randomBytes(32).toString("base64url");
}

/** What the database keeps instead of the token */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
