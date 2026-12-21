// Run with: pnpm test:products  (Node's built-in test runner, no extra deps)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  downloadsLeft,
  formatFileSize,
  grantState,
  isDigital,
  maskEmail,
  safeFileName,
} from "./digital.ts";
import { hashToken, newDownloadToken } from "./digital-token.ts";

test("digital: only kind 'digital' counts", () => {
  assert.equal(isDigital({ kind: "digital" }), true);
  assert.equal(isDigital({ kind: "physical" }), false);
  assert.equal(isDigital({}), false);
  assert.equal(isDigital(null), false);
});

test("download tokens are long, random and stored only as a hash", () => {
  const a = newDownloadToken();
  const b = newDownloadToken();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.match(hashToken(a), /^[0-9a-f]{64}$/);
  assert.equal(hashToken(a), hashToken(a));
  assert.notEqual(hashToken(a), hashToken(b));
});

test("a grant is live, used up or switched off", () => {
  assert.equal(grantState({ revoked_at: null, downloads_used: 0, max_downloads: 5 }), "live");
  assert.equal(grantState({ revoked_at: null, downloads_used: 5, max_downloads: 5 }), "used_up");
  assert.equal(grantState({ revoked_at: "2026-12-20", downloads_used: 1, max_downloads: 5 }), "revoked");
  assert.equal(downloadsLeft({ downloads_used: 2, max_downloads: 5 }), 3);
  assert.equal(downloadsLeft({ downloads_used: 9, max_downloads: 5 }), 0);
});

test("the email is masked when shown on a page", () => {
  assert.equal(maskEmail("swapnil@example.com"), "s•••l@example.com");
  assert.equal(maskEmail("ab@x.de"), "a•@x.de");
  assert.equal(maskEmail("a@x.de"), "a@x.de");
  assert.equal(maskEmail("not-an-email"), "");
});

test("file sizes read like 12.4 MB", () => {
  assert.equal(formatFileSize(null), "");
  assert.equal(formatFileSize(900), "900 B");
  assert.equal(formatFileSize(2048), "2 KB");
  assert.equal(formatFileSize(13_000_000), "12.4 MB");
});

test("uploaded file names are made safe for a storage path", () => {
  assert.equal(safeFileName("My Wallpaper (4K).png"), "my-wallpaper-4k.png");
  assert.equal(safeFileName("../../etc/passwd"), "etc-passwd");
  assert.equal(safeFileName("   "), "file");
});
