// Run with: pnpm test:products  (Node's built-in test runner, no extra deps)
import { test } from "node:test";
import assert from "node:assert/strict";
import { absoluteImage, clampQuantity, inShop, isCloseKey, nextFocusIndex, productStock } from "./view.ts";

test("stock: missing, zero or negative stock is out of stock", () => {
  assert.deepEqual(productStock(null), { status: "out", available: 0, percent: 0 });
  assert.deepEqual(productStock(undefined), { status: "out", available: 0, percent: 0 });
  assert.deepEqual(productStock(0), { status: "out", available: 0, percent: 0 });
  assert.deepEqual(productStock(-3), { status: "out", available: 0, percent: 0 });
});

test("stock: low at or below the threshold, otherwise in stock", () => {
  assert.equal(productStock(2, 3).status, "low");
  assert.equal(productStock(3, 3).status, "low");
  assert.equal(productStock(4, 3).status, "in");
  // no threshold given: the products table default is 5
  assert.equal(productStock(5).status, "low");
  assert.equal(productStock(6).status, "in");
});

test("stock: the bar is a share of 100 and never over 100", () => {
  assert.equal(productStock(4).percent, 4);
  assert.equal(productStock(100).percent, 100);
  assert.equal(productStock(250).percent, 100);
  assert.equal(productStock(4).available, 4);
});

test("quantity stays between 1 and what is in stock", () => {
  assert.equal(clampQuantity(0, 5), 1);
  assert.equal(clampQuantity(-2, 5), 1);
  assert.equal(clampQuantity(3, 5), 3);
  assert.equal(clampQuantity(9, 5), 5);
  assert.equal(clampQuantity(2.7, 5), 2);
  assert.equal(clampQuantity(Number.NaN, 5), 1);
  // nothing in stock: still 1, the buttons are disabled instead
  assert.equal(clampQuantity(3, 0), 1);
});

test("Escape closes the quick view, other keys do not", () => {
  assert.equal(isCloseKey("Escape"), true);
  assert.equal(isCloseKey("Esc"), true);
  assert.equal(isCloseKey("Enter"), false);
  assert.equal(isCloseKey("Tab"), false);
});

test("Tab focus wraps inside the dialog", () => {
  // 3 focusable elements, index 0..2
  assert.equal(nextFocusIndex(2, 3, false), 0); // Tab on the last goes to the first
  assert.equal(nextFocusIndex(0, 3, true), 2); // Shift+Tab on the first goes to the last
  assert.equal(nextFocusIndex(1, 3, false), null); // in the middle: let the browser move focus
  assert.equal(nextFocusIndex(1, 3, true), null);
  assert.equal(nextFocusIndex(-1, 3, false), 0); // focus outside the dialog: bring it back in
  assert.equal(nextFocusIndex(-1, 3, true), 2);
  assert.equal(nextFocusIndex(0, 0, false), null); // nothing focusable
});

test("only products marked hidden leave the shop", () => {
  assert.equal(inShop({ hidden: true }), false);
  assert.equal(inShop({ hidden: false }), true);
  // Before the migration there is no such column
  assert.equal(inShop({}), true);
});

test("pictures from the public folder get a full address for Stripe", () => {
  assert.deepEqual(absoluteImage("/shop/mug.webp"), ["https://swapnilsrivastava.eu/shop/mug.webp"]);
  assert.deepEqual(absoluteImage("https://x.supabase.co/a.png"), ["https://x.supabase.co/a.png"]);
  assert.deepEqual(absoluteImage("//evil.example/a.png"), []);
  assert.deepEqual(absoluteImage("mug.png"), []);
  assert.deepEqual(absoluteImage(null), []);
});
