import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLegalRequest, receiptFor, receivedText, PRIVACY_KINDS } from "./legalRequest.ts";
import type { LegalRequest } from "./legalRequest.ts";

const form = { kind: "withdrawal", name: " Ada\nLovelace ", email: "ada@example.com", orderRef: "C7EDC624", locale: "de-DE" };
const ok = (body: unknown): LegalRequest => {
  const parsed = parseLegalRequest(body);
  assert.ok("request" in parsed, JSON.stringify(parsed));
  return parsed.request;
};

test("a complete withdrawal is accepted and tidied", () => {
  assert.deepEqual(ok(form), { kind: "withdrawal", name: "Ada Lovelace", email: "ada@example.com", order_ref: "C7EDC624", message: null, locale: "de-DE" });
});

test("missing or wrong fields are named", () => {
  const wrong: [object, string][] = [
    [{ kind: "refund" }, "kind"],
    [{ name: " " }, "name"],
    [{ name: "a".repeat(121) }, "name"],
    [{ email: "ada" }, "email"],
    [{ email: "ada@example.com, eve@example.com" }, "email"],
    [{ orderRef: "" }, "orderRef"],
    [{ message: "a".repeat(2001) }, "message"],
  ];
  for (const [change, field] of wrong) assert.deepEqual(parseLegalRequest({ ...form, ...change }), { invalid: field });
  assert.deepEqual(parseLegalRequest(null), { invalid: "kind" });
});

test("a privacy request needs no order, and an unknown language gets English", () => {
  for (const kind of PRIVACY_KINDS) assert.equal(ok({ ...form, kind, orderRef: undefined, locale: "xx" }).locale, "en-US");
});

test("the receipt repeats the statement with date and time, in every language", () => {
  const at = new Date("2026-12-25T21:05:09Z");
  for (const locale of ["en-US", "de-DE", "fr-FR", "hi-IN"]) {
    const { rows, subject } = receiptFor(ok({ ...form, locale, message: "Bitte erstatten" }), at);
    const values = rows.map(([, value]) => value);
    assert.ok(subject);
    for (const part of ["Ada Lovelace", "ada@example.com", "C7EDC624", "Bitte erstatten", receivedText(at, locale)]) assert.ok(values.includes(part), `${locale}: ${part}`);
  }
  // 21:05:09 UTC is 22:05:09 in Germany in winter
  assert.match(receivedText(at, "de-DE"), /25\. Dezember 2026.*22:05:09 MEZ/);
});
