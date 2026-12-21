import { supaServerClient } from "../../supa-server-client";
import { quoteLineRefund, type RefundLine } from "../lineRefund";
import { orderNumber } from "../orders";
import { refunderFor } from "./paymentRefunds";
import { euro, sendAdminOrderEmail } from "./refunds";
import { SITE_URL } from "./mailer";

export type LineRefundError =
  | "not_found"
  | "not_a_product"
  | "already_refunded"
  | "nothing_left"
  | "order_closed"
  | "no_payment"
  | "provider_failed";

export interface LineRefundOutcome {
  ok: boolean;
  error?: LineRefundError;
  amount?: number;
  restocked?: number;
  downloadsOff?: number;
}

/** Statuses where a product refund makes no sense (already all back, or in a dispute) */
const CLOSED = new Set(["refunded", "disputed", "dispute_lost"]);

/**
 * Refunds one order line through the provider that took the payment, then
 * restocks it (shipped products) and switches off its download. The provider's
 * refund webhook then marks the order Partly refunded as for any refund.
 */
export async function refundOrderLine(itemId: string): Promise<LineRefundOutcome> {
  if (!supaServerClient) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  const db = supaServerClient;

  const { data: item } = await db.from("order_items").select("id, order_id").eq("id", itemId).maybeSingle();
  if (!item) return { ok: false, error: "not_found" };

  const { data: order, error } = await db
    .from("orders")
    .select("id, status, total, payment_method, payment_intent_id, metadata, order_items(id, name, quantity, price, product_id, refunded_at, refunded_amount)")
    .eq("id", item.order_id)
    .single();
  if (error || !order) throw new Error(`Loading the order failed: ${error?.message}`);

  if (CLOSED.has(order.status)) return { ok: false, error: "order_closed" };
  const refunder = refunderFor(order.payment_method);
  if (!refunder || !order.payment_intent_id) return { ok: false, error: "no_payment" };

  const metadata = (order.metadata ?? {}) as Record<string, unknown>;
  const alreadyRefunded = Number(metadata.amount_refunded ?? 0) || 0;
  const lines = (order.order_items ?? []) as unknown as RefundLine[];
  const quote = quoteLineRefund(lines, itemId, Number(order.total), alreadyRefunded);
  if (quote.blocked) return { ok: false, error: quote.blocked };

  // Mark first, so a second press can't refund the same line again
  const { data: claimed, error: claimError } = await db.rpc("claim_line_refund", { p_item_id: itemId, p_amount: quote.amount });
  if (claimError) throw new Error(`claim_line_refund failed: ${claimError.message}`);
  if (!claimed) return { ok: false, error: "already_refunded" };

  const line = lines.find((l) => l.id === itemId)!;
  let refundId: string;
  try {
    ({ id: refundId } = await refunder.refund({
      paymentRef: order.payment_intent_id,
      amount: quote.amount,
      idempotencyKey: `line-refund-${itemId}`,
      note: `Refund for ${line.name ?? "an item"} (order ${orderNumber(order)})`,
    }));
  } catch (providerError) {
    console.error(`Refunding line ${itemId} failed:`, providerError);
    await db.rpc("release_line_refund", { p_item_id: itemId });
    return { ok: false, error: "provider_failed" };
  }

  // The money is back with the buyer: from here on, report problems, don't undo
  let restocked = 0;
  let downloadsOff = 0;
  const notes: string[] = [];
  const { data: finished, error: finishError } = await db.rpc("finish_line_refund", { p_item_id: itemId, p_refund_ref: refundId });
  if (finishError) {
    console.error(`finish_line_refund for ${itemId} failed:`, finishError);
    notes.push("Putting it back in stock or switching off its download FAILED: check the product and the order page.");
  } else {
    const result = finished as unknown as { restocked: number; stock: number | null; downloads_off: number };
    restocked = result.restocked ?? 0;
    downloadsOff = result.downloads_off ?? 0;
    if (restocked > 0) notes.push(`Put back into stock: +${restocked} (now ${result.stock}).`);
    if (downloadsOff > 0) notes.push("Its download link is switched off.");
  }

  await sendAdminOrderEmail({
    title: "Product refunded",
    subject: `Refunded ${euro(quote.amount)}: ${line.name ?? "item"} in order ${orderNumber(order)}`,
    lines: [`You refunded ${line.name ?? "an item"} from order ${orderNumber(order)}: ${euro(quote.amount)}, tax included.`, ...notes],
    details: [["Refund", `${refundId} (${order.payment_method === "paypal" ? "PayPal" : "Stripe"})`]],
    button: { label: "Open order", href: `${SITE_URL}/admin/orders/${order.id}` },
  });

  return { ok: true, amount: quote.amount, restocked, downloadsOff };
}
