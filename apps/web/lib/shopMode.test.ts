import assert from "node:assert/strict";
import { test } from "node:test";
import { isTestKey, parseVatMode, paymentTaxNote, vatInside } from "./shopMode.ts";

test("no VAT unless it is switched on explicitly", () => {
  assert.equal(parseVatMode(undefined), "none");
  assert.equal(parseVatMode(""), "none");
  assert.equal(parseVatMode("yes"), "none");
  assert.equal(parseVatMode(" Included "), "included");
});

test("only a live key makes it a real shop", () => {
  assert.equal(isTestKey("pk_live_abc"), false);
  assert.equal(isTestKey("sk_live_abc"), false);
  assert.equal(isTestKey("pk_test_abc"), true);
  assert.equal(isTestKey(undefined), true);
});

test("the VAT inside a final price", () => {
  assert.equal(vatInside(9), 1.44);
  assert.equal(vatInside(119), 19);
  assert.equal(vatInside(0), 0);
});

test("the § 19 note is only claimed by a live small business", () => {
  assert.equal(paymentTaxNote("none", true), null);
  assert.match(paymentTaxNote("none", false) ?? "", /§ 19 UStG/);
  assert.match(paymentTaxNote("included", false) ?? "", /include 19% VAT/);
});
