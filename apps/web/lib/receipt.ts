// What the success page shows after a payment (shop audit S9): the order
// number, what was bought and the total, read once by /api/order-receipt.
// Kept free of Stripe and Supabase imports so it can be unit tested.

export type ReceiptLookup =
  | { provider: "stripe"; id: string }
  | { provider: "paypal"; id: string };

export interface ReceiptLine {
  name: string;
  quantity: number;
  /** Line total in euros (unit price × quantity) */
  amount: number;
}

export interface Receipt {
  /** paid: money taken; not_paid: the payment was not completed */
  status: "paid" | "not_paid";
  /** Short order number as in emails and admin; null while the order is still being saved */
  number: string | null;
  method: "card" | "paypal";
  total: number;
  lines: ReceiptLine[];
}

const STRIPE_SESSION = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const PAYPAL_ORDER = /^[A-Z0-9]{10,30}$/;

/** Reads ?session_id= (Stripe) or ?paypal= (PayPal) from the success page URL */
export function parseReceiptQuery(query: Record<string, string | string[] | undefined>): ReceiptLookup | null {
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  const session = one(query.session_id);
  if (STRIPE_SESSION.test(session)) return { provider: "stripe", id: session };
  const paypal = one(query.paypal);
  if (PAYPAL_ORDER.test(paypal)) return { provider: "paypal", id: paypal };
  return null;
}

const money = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

export interface SavedOrder {
  id: string;
  total: number;
  payment_method: string | null;
  /** payment_released is set when a held card payment was released (S18) */
  metadata?: Record<string, unknown> | null;
  order_items: { name: string | null; quantity: number; price: number; product_id: string | null; products?: { name: string } | null }[];
}

/** Receipt from an order saved by the webhook or PayPal capture: products first, then tax and delivery */
export function receiptFromOrder(order: SavedOrder): Receipt {
  const items = [...order.order_items.filter((i) => i.product_id), ...order.order_items.filter((i) => !i.product_id)];
  return {
    status: order.metadata?.payment_released ? "not_paid" : "paid",
    number: order.id.slice(0, 8).toUpperCase(),
    method: order.payment_method === "paypal" ? "paypal" : "card",
    total: money(order.total),
    lines: items.map((item) => ({
      name: item.name || item.products?.name || "Item",
      quantity: Number(item.quantity) || 1,
      amount: money(Number(item.price) * (Number(item.quantity) || 1)),
    })),
  };
}

export interface StripeLineLike {
  description?: string | null;
  quantity?: number | null;
  amount_total?: number | null;
}

/**
 * Receipt straight from the Stripe Checkout session, for the seconds before the
 * webhook has saved the order. Amounts from Stripe are in cents.
 */
export function receiptFromStripeSession(
  session: {
    payment_status?: string | null;
    /** "complete" also covers a card reserved for capture after the stock check (S18) */
    status?: string | null;
    amount_total?: number | null;
    line_items?: { data?: StripeLineLike[] } | null;
    /** Delivery is a Stripe shipping rate (shop audit S12) */
    shipping_cost?: { amount_total?: number | null } | null;
  },
  savedNumber: string | null
): Receipt {
  return {
    status:
      session.payment_status === "paid" || session.payment_status === "no_payment_required" || session.status === "complete"
        ? "paid"
        : "not_paid",
    number: savedNumber,
    method: "card",
    total: money((session.amount_total ?? 0) / 100),
    lines: [
      ...(session.line_items?.data ?? []).map((line) => ({
        name: line.description || "Item",
        quantity: line.quantity ?? 1,
        amount: money((line.amount_total ?? 0) / 100),
      })),
      ...((session.shipping_cost?.amount_total ?? 0) > 0
        ? [{ name: "Delivery", quantity: 1, amount: money((session.shipping_cost!.amount_total ?? 0) / 100) }]
        : []),
    ],
  };
}
