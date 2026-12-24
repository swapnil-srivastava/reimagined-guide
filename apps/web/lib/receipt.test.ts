import { test } from "node:test";
import assert from "node:assert/strict";
import { parseReceiptQuery, receiptFromOrder, receiptFromStripeSession } from "./receipt.ts";

test("reads a Stripe session id or a PayPal order id, nothing else", () => {
  assert.deepEqual(parseReceiptQuery({ session_id: "cs_test_a1B2c3D4e5F6g7" }), { provider: "stripe", id: "cs_test_a1B2c3D4e5F6g7" });
  assert.deepEqual(parseReceiptQuery({ paypal: "5O190127TN364715T" }), { provider: "paypal", id: "5O190127TN364715T" });
  assert.equal(parseReceiptQuery({}), null);
  assert.equal(parseReceiptQuery({ session_id: "{CHECKOUT_SESSION_ID}" }), null);
  assert.equal(parseReceiptQuery({ session_id: "cs_test_x'; drop" }), null);
  assert.equal(parseReceiptQuery({ paypal: "abc" }), null);
});

test("a saved order gives its number, products first, then tax and delivery", () => {
  const receipt = receiptFromOrder({
    id: "1265cc1f-aaaa-bbbb-cccc-000000000000",
    total: 29.61,
    payment_method: "paypal",
    order_items: [
      { name: "Tax", quantity: 1, price: 3.61, product_id: null },
      { name: null, quantity: 2, price: 10, product_id: "p1", products: { name: "Aquaman" } },
      { name: "DHL", quantity: 1, price: 5, product_id: null },
    ],
  });
  assert.equal(receipt.number, "1265CC1F");
  assert.equal(receipt.method, "paypal");
  assert.deepEqual(receipt.lines.map((l) => [l.name, l.quantity, l.amount]), [["Aquaman", 2, 20], ["Tax", 1, 3.61], ["DHL", 1, 5]]);
});

test("a Stripe session not yet saved shows its lines without a number; unpaid is not paid", () => {
  const paid = receiptFromStripeSession(
    { payment_status: "paid", amount_total: 2261, line_items: { data: [{ description: "Batman", quantity: 1, amount_total: 1900 }] } },
    null
  );
  assert.equal(paid.status, "paid");
  assert.equal(paid.number, null);
  assert.equal(paid.total, 22.61);
  assert.deepEqual(paid.lines, [{ name: "Batman", quantity: 1, amount: 19 }]);
  assert.equal(receiptFromStripeSession({ payment_status: "unpaid", amount_total: 1000 }, null).status, "not_paid");
});

test("delivery sent as a Stripe shipping rate shows as its own line", () => {
  const r = receiptFromStripeSession({ payment_status: "paid", amount_total: 2761, shipping_cost: { amount_total: 500 }, line_items: { data: [{ description: "Batman", quantity: 1, amount_total: 2261 }] } }, null);
  assert.deepEqual(r.lines.at(-1), { name: "Delivery", quantity: 1, amount: 5 });
});

test("a card reserved until the stock check counts as paid; a released one doesn't", () => {
  assert.equal(receiptFromStripeSession({ payment_status: "unpaid", status: "complete", amount_total: 100 }, null).status, "paid");
  const released = receiptFromOrder({ id: "abcdef12-0000", total: 10, payment_method: "card", metadata: { payment_released: "sold_out" }, order_items: [] });
  assert.equal(released.status, "not_paid");
});
