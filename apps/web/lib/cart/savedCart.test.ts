import { test } from "node:test";
import assert from "node:assert/strict";
import { addedSince, cleanLines, parseTabCart, restoreCart, sameLines, TAB_CART_MAX_AGE_MS } from "./savedCart.ts";

const SHIRT = "10000000-0000-4000-8000-000000000001";
const POSTER = "10000000-0000-4000-8000-000000000002";
const FILE = "10000000-0000-4000-8000-000000000003";
const CART = "20000000-0000-4000-8000-000000000001";
const NOW = 1_800_000_000_000;
const stored = (over = {}) => JSON.stringify({ cartId: CART, lines: [{ id: SHIRT, quantity: 2 }], at: NOW, ...over });

test("keeps only valid ids and quantities, and nothing else about the product", () => {
  assert.deepEqual(
    cleanLines([{ id: SHIRT, quantity: 2, name: "T-shirt", price: 1 }, { id: "x", quantity: 1 }, { id: POSTER, quantity: 0 }, null, 5]),
    [{ id: SHIRT, quantity: 2 }]
  );
  assert.deepEqual(cleanLines([{ id: SHIRT, quantity: 1 }, { id: SHIRT, quantity: 2 }]), [{ id: SHIRT, quantity: 3 }]);
  assert.deepEqual(cleanLines("nope"), []);
});

test("a guest cart lasts 24 hours untouched, not longer", () => {
  assert.deepEqual(parseTabCart(stored(), NOW + TAB_CART_MAX_AGE_MS - 1)?.lines, [{ id: SHIRT, quantity: 2 }]);
  assert.equal(parseTabCart(stored(), NOW + TAB_CART_MAX_AGE_MS), null);
});

test("broken or empty stored carts are ignored", () => {
  for (const raw of [null, "", "{", "null", "[]", stored({ lines: [] }), stored({ cartId: "1" }), stored({ at: "today" })]) {
    assert.equal(parseTabCart(raw, NOW), null);
  }
});

test("finds what was added while the stored cart was loading", () => {
  const before = [{ id: SHIRT, quantity: 2 }];
  assert.deepEqual(addedSince(before, [{ id: SHIRT, quantity: 3 }, { id: POSTER, quantity: 1 }]), [{ id: SHIRT, quantity: 1 }, { id: POSTER, quantity: 1 }]);
  assert.deepEqual(addedSince(before, []), []);
});

test("same cart in another order is the same cart", () => {
  const a = [{ id: SHIRT, quantity: 2 }, { id: POSTER, quantity: 1 }];
  assert.equal(sameLines(a, [a[1], a[0]]), true);
  assert.equal(sameLines(a, [a[0]]), false);
  assert.equal(sameLines(a, [a[0], { id: POSTER, quantity: 2 }]), false);
});

test("restores with fresh price and stock, and reports what changed", () => {
  const products = [
    { id: SHIRT, name: "T-shirt", price: 12, stock: 2, kind: "physical" },
    { id: POSTER, name: "Poster", price: 5, stock: 0, kind: "physical" },
    { id: FILE, name: "Wallpaper", price: 3, stock: 9, kind: "digital" },
  ];
  const cart = restoreCart(
    [{ id: SHIRT, quantity: 3 }, { id: POSTER, quantity: 1 }, { id: FILE, quantity: 2 }, { id: CART, quantity: 1 }],
    products
  );
  assert.deepEqual(cart.items.map((i) => [i.name, i.price, i.quantity]), [["T-shirt", 12, 2], ["Wallpaper", 3, 1]]);
  assert.deepEqual(cart.gone, ["Poster"]);
  assert.deepEqual(cart.reduced, [{ name: "T-shirt", quantity: 2 }]);
});

test("a product hidden from the shop leaves the kept cart, by name", () => {
  const cart = restoreCart([{ id: SHIRT, quantity: 2 }], [{ id: SHIRT, name: "T-shirt", stock: 9, hidden: true }]);
  assert.deepEqual(cart, { items: [], gone: ["T-shirt"], reduced: [] });
});
