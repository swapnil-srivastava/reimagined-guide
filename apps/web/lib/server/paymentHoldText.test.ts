import { test } from "node:test";
import assert from "node:assert/strict";
import { soldOutLines, stockShortfalls } from "./paymentHoldText.ts";

test("sold-out lines say what ran out", () => {
  assert.deepEqual(soldOutLines([{ name: "Aquaman", ordered: 1, in_stock: 0 }, { name: "Batman", ordered: 3, in_stock: 2 }]), [
    "Aquaman: sold out",
    "Batman: you ordered 3, only 2 left",
  ]);
});

test("a PayPal cart is short when stock dropped below what was ordered", () => {
  const products = [{ id: "a", name: "Aquaman", stock: 1 }, { id: "b", name: "Batman", stock: 5 }];
  assert.deepEqual(stockShortfalls([{ product_id: "a", quantity: 1 }, { product_id: "b", quantity: 2 }], products), []);
  assert.deepEqual(stockShortfalls([{ product_id: "a", quantity: 2 }], products), [{ name: "Aquaman", ordered: 2, in_stock: 1 }]);
  assert.deepEqual(stockShortfalls([{ product_id: "gone", quantity: 1 }], products), [{ name: "An item", ordered: 1, in_stock: 0 }]);
  assert.deepEqual(stockShortfalls([{ product_id: null, quantity: 1 }], products), []);
});
