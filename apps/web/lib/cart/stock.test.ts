import { test } from "node:test";
import assert from "node:assert/strict";
import { addableQuantity, atMinimumQuantity, atStockLimit, capAtStock, quantityInCart, stockLimit } from "./stock.ts";

test("stock limit reads the stock figure", () => {
  assert.equal(stockLimit(3), 3);
  assert.equal(stockLimit(2.9), 2);
  assert.equal(stockLimit(-1), 0);
  assert.equal(stockLimit(null), Infinity);
  assert.equal(stockLimit(undefined), Infinity);
});

test("quantity in cart finds the product", () => {
  const cart = [{ id: "a", quantity: 2 }, { id: 7, quantity: 1 }];
  assert.equal(quantityInCart(cart, "a"), 2);
  assert.equal(quantityInCart(cart, 7), 1);
  assert.equal(quantityInCart(cart, "b"), 0);
  assert.equal(quantityInCart(null, "a"), 0);
});

test("only what is left in stock can be added", () => {
  // The audit case: 1 in stock, cart reached 3
  assert.equal(addableQuantity(1, 0, 1), 1);
  assert.equal(addableQuantity(1, 1, 1), 0);
  assert.equal(addableQuantity(5, 3, 4), 2);
  assert.equal(addableQuantity(5, 0, 2), 2);
  assert.equal(addableQuantity(0, 0, 1), 0);
  assert.equal(addableQuantity(null, 10, 3), 3);
  assert.equal(addableQuantity(5, 7, 1), 0);
});

test("cart quantities are capped at stock", () => {
  assert.equal(capAtStock(3, 1), 1);
  assert.equal(capAtStock(2, 5), 2);
  assert.equal(capAtStock(4, null), 4);
  assert.equal(capAtStock(3, 0), 1);
  assert.equal(atStockLimit(1, 1), true);
  assert.equal(atStockLimit(1, 2), false);
  assert.equal(atStockLimit(50, null), false);
});

test("the quantity never goes below 1", () => {
  assert.equal(atMinimumQuantity(1), true);
  assert.equal(atMinimumQuantity(0), true);
  assert.equal(atMinimumQuantity(Number.NaN), true);
  assert.equal(atMinimumQuantity(2), false);
});
