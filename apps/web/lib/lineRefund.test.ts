import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteLineRefund, type RefundLine } from "./lineRefund.ts";

const product = (id: string, price: number, quantity = 1, refunded?: number): RefundLine => ({
  id, name: id, price, quantity, product_id: `p-${id}`,
  refunded_at: refunded !== undefined ? "2026-12-21T00:00:00Z" : null,
  refunded_amount: refunded ?? null,
});
const tax = (amount: number): RefundLine => ({ id: "tax", name: "Tax (19%)", price: amount, quantity: 1, product_id: null });
const delivery = (amount: number): RefundLine => ({ id: "del", name: "Express Delivery", price: amount, quantity: 1, product_id: null });

test("a single digital line gets back what was paid, tax included", () => {
  const lines = [product("a", 100), tax(19)];
  assert.deepEqual(quoteLineRefund(lines, "a", 119, 0), { amount: 119 });
});

test("two lines split tax by value; delivery stays", () => {
  const lines = [product("a", 100), product("b", 50, 2), tax(38), delivery(5)];
  // paid 243; refundable 238; a is half the product value
  assert.deepEqual(quoteLineRefund(lines, "a", 243, 0), { amount: 119 });
  assert.deepEqual(quoteLineRefund(lines, "b", 243, 0), { amount: 119 });
});

test("a promo discount is shared by every line", () => {
  const lines = [product("a", 100), product("b", 100), tax(38)];
  // 10% off: paid 214.20
  assert.deepEqual(quoteLineRefund(lines, "a", 214.2, 0), { amount: 107.1 });
});

test("the last line gets the remainder so rounding adds up", () => {
  const lines = [product("a", 10), product("b", 10), product("c", 10, 1, 11.9), tax(5.7)];
  const first = quoteLineRefund(lines, "a", 35.7, 11.9);
  assert.equal(first.amount, 11.9);
  const after = lines.map((l) => (l.id === "a" ? { ...l, refunded_at: "x", refunded_amount: first.amount } : l));
  assert.deepEqual(quoteLineRefund(after, "b", 35.7, 23.8), { amount: 11.9 });
});

test("odd cents: the three shares add up to the total exactly", () => {
  let lines = [product("a", 10), product("b", 10), product("c", 10), tax(5.7)];
  let refunded = 0;
  for (const id of ["a", "b", "c"]) {
    const { amount } = quoteLineRefund(lines, id, 35.71, refunded);
    refunded = Math.round((refunded + amount) * 100) / 100;
    lines = lines.map((l) => (l.id === id ? { ...l, refunded_at: "x", refunded_amount: amount } : l));
  }
  assert.equal(refunded, 35.71);
});

test("never more than is left to refund", () => {
  const lines = [product("a", 100), tax(19)];
  assert.deepEqual(quoteLineRefund(lines, "a", 119, 100), { amount: 19 });
  assert.equal(quoteLineRefund(lines, "a", 119, 119).blocked, "nothing_left");
});

test("tax rows, delivery and refunded lines can't be refunded", () => {
  const lines = [product("a", 100, 1, 119), tax(19)];
  assert.equal(quoteLineRefund(lines, "tax", 119, 0).blocked, "not_a_product");
  assert.equal(quoteLineRefund(lines, "a", 119, 0).blocked, "already_refunded");
});
