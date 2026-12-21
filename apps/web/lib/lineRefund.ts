// How much a refund of one order line gives back (Swapnil, 2026-12-20:
// partial refunds are made per product in admin orders).
//
// The buyer paid the order total: products + tax - discount + delivery. A
// product line gets back its share of everything except delivery, so tax and
// any promo discount are split by line value. Delivery is never refunded with
// a product. The last product line to be refunded gets whatever is left, so
// rounding never leaves a cent behind or refunds one too many.

export interface RefundLine {
  id: string;
  name: string | null;
  quantity: number;
  price: number;
  product_id: string | null;
  refunded_at?: string | null;
  refunded_amount?: number | null;
}

const cents = (amount: number) => Math.round(amount * 100);

/** Tax rows are saved as items without a product, named "Tax (19%)" */
export const isTaxRow = (line: RefundLine) => !line.product_id && /^tax\b/i.test((line.name ?? "").trim());

/** Delivery rows: items without a product that aren't tax */
export const isDeliveryRow = (line: RefundLine) => !line.product_id && !isTaxRow(line);

export interface LineRefundQuote {
  /** In euros, rounded to the cent */
  amount: number;
  /** Why it can't be refunded, if it can't */
  blocked?: "not_a_product" | "already_refunded" | "nothing_left";
}

/**
 * What refunding `lineId` gives back, given every line of the order, what
 * the buyer paid (orders.total) and what has been refunded so far by any
 * means (orders.metadata.amount_refunded).
 */
export function quoteLineRefund(
  lines: RefundLine[],
  lineId: string,
  paidTotal: number,
  alreadyRefunded: number
): LineRefundQuote {
  const line = lines.find((l) => l.id === lineId);
  if (!line || !line.product_id) return { amount: 0, blocked: "not_a_product" };
  if (line.refunded_at) return { amount: 0, blocked: "already_refunded" };

  const products = lines.filter((l) => l.product_id);
  const value = (l: RefundLine) => cents(Number(l.price) * l.quantity);
  const productCents = products.reduce((sum, l) => sum + value(l), 0);
  const deliveryCents = lines.filter(isDeliveryRow).reduce((sum, l) => sum + value(l), 0);
  // What the products cost the buyer, tax and discount included
  const refundableCents = Math.max(cents(paidTotal) - deliveryCents, 0);
  const leftCents = Math.max(cents(paidTotal) - cents(alreadyRefunded), 0);

  const open = products.filter((l) => !l.refunded_at);
  let amountCents: number;
  if (open.length === 1) {
    const linesRefundedCents = products
      .filter((l) => l.refunded_at)
      .reduce((sum, l) => sum + cents(Number(l.refunded_amount ?? 0)), 0);
    amountCents = refundableCents - linesRefundedCents;
  } else {
    amountCents = productCents > 0 ? Math.round((refundableCents * value(line)) / productCents) : 0;
  }
  amountCents = Math.min(Math.max(amountCents, 0), leftCents);
  if (amountCents <= 0) return { amount: 0, blocked: "nothing_left" };
  return { amount: amountCents / 100 };
}
