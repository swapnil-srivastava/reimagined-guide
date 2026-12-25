import { test } from "node:test";
import assert from "node:assert/strict";
import { CONSENT_VERSION, parseConsent, serializeConsent } from "./consent.ts";

const now = Date.UTC(2026, 11, 25);
const day = 24 * 60 * 60 * 1000;

test("a saved choice is read back", () => {
  assert.deepEqual(parseConsent(serializeConsent({ media: true }, now), now), { media: true });
  assert.deepEqual(parseConsent(serializeConsent({ media: false }, now), now + day), { media: false });
});

test("no valid choice means not asked yet, never consent", () => {
  const bad = [
    null,
    "",
    "granted",
    '"granted"',
    "true",
    "null",
    "{}",
    JSON.stringify({ version: CONSENT_VERSION, media: "true", at: now }),
    JSON.stringify({ version: CONSENT_VERSION - 1, media: true, at: now }),
    JSON.stringify({ version: CONSENT_VERSION, media: true }),
  ];
  for (const raw of bad) assert.equal(parseConsent(raw, now), null, String(raw));
});

test("a choice is asked again after a year", () => {
  const raw = serializeConsent({ media: true }, now);
  assert.deepEqual(parseConsent(raw, now + 365 * day), { media: true });
  assert.equal(parseConsent(raw, now + 366 * day), null);
});
