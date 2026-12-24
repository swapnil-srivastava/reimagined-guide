// Run with: pnpm test:products  (Node's built-in test runner, no extra deps)
import { test } from "node:test";
import assert from "node:assert/strict";
import { deliveryCharge, deliveryOptions } from "./delivery.ts";

test("delivery: a cart to ship without an option is refused, not free", () => {
  assert.deepEqual(deliveryCharge(null, true), { ok: false, reason: "missing" });
  assert.deepEqual(deliveryCharge(undefined, true), { ok: false, reason: "missing" });
  assert.deepEqual(deliveryCharge("", true), { ok: false, reason: "missing" });
});

test("delivery: an unknown option is refused", () => {
  assert.deepEqual(deliveryCharge("pigeon", true), { ok: false, reason: "unknown" });
});

test("delivery: a known option costs its price", () => {
  for (const option of deliveryOptions) {
    assert.deepEqual(deliveryCharge(option.id, true), { ok: true, price: option.deliveryPrice });
  }
  assert.deepEqual(deliveryCharge("hermes", true), { ok: true, price: 4.5 });
});

test("delivery: downloads only cost nothing, with or without an option", () => {
  assert.deepEqual(deliveryCharge(null, false), { ok: true, price: 0 });
  assert.deepEqual(deliveryCharge("dhl", false), { ok: true, price: 0 });
});
