import Stripe from "stripe";
import { supaServerClient } from "../../supa-server-client";
import { ADMIN_EMAIL, SITE_URL, escapeHtml, sendMail } from "./mailer";
import { emailLayout, paragraph } from "./emailLayout";
import { DOWNLOAD_COUNTRY_MESSAGE } from "../downloadCountries";
import { soldOutLines, type HeldShortfall } from "./paymentHoldText";

// Card payments for shop carts are only reserved at checkout (Stripe manual
// capture) and taken once the webhook has confirmed the stock (shop audit S18,
// Swapnil 2026-12-24). If an item sold out in the meantime, the reservation is
// released, so the buyer is never charged for it. Kept behind this small
// interface so the provider can be swapped (third-party-adapter rule).

export interface PaymentHold {
  /** True when this payment is reserved and still waits to be taken */
  isHeld(paymentRef: string): Promise<boolean>;
  /** Takes the reserved money; throws if the provider refuses */
  capture(paymentRef: string): Promise<void>;
  /** Releases the reservation; the buyer is not charged */
  release(paymentRef: string): Promise<void>;
}

function stripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  return new Stripe(key);
}

export const stripeHold: PaymentHold = {
  async isHeld(paymentRef) {
    if (!paymentRef.startsWith("pi_")) return false;
    const intent = await stripeClient().paymentIntents.retrieve(paymentRef);
    return intent.status === "requires_capture";
  },
  async capture(paymentRef) {
    // Same key on a retry, so the money is never taken twice
    await stripeClient().paymentIntents.capture(paymentRef, {}, { idempotencyKey: `capture-${paymentRef}` });
  },
  async release(paymentRef) {
    await stripeClient().paymentIntents.cancel(paymentRef, {}, { idempotencyKey: `release-${paymentRef}` });
  },
};

/** country: a download paid with a card from a country we don't sell downloads to */
export type ReleaseReason = "sold_out" | "capture_failed" | "country";

const ADMIN_REASON: Record<ReleaseReason, { subject: string; because: string }> = {
  sold_out: { subject: "sold out", because: "stock ran out while the buyer paid" },
  capture_failed: { subject: "payment not taken", because: "Stripe would not take the reserved payment" },
  country: { subject: "country not served", because: "the card is from a country where downloads are not sold" },
};

/**
 * The order was saved and its stock lowered, but something was short (or the
 * capture failed): release the payment, put the stock back (mark_order_refunded
 * skips what was never there) and tell the buyer and the admin.
 */
export async function releaseHeldOrder(options: {
  hold: PaymentHold;
  paymentRef: string;
  orderId: string;
  orderNumber: string;
  customerEmail: string | null;
  shortfalls: HeldShortfall[];
  reason: ReleaseReason;
}): Promise<void> {
  const { hold, paymentRef, orderId, orderNumber, customerEmail, shortfalls, reason } = options;
  let released = true;
  try {
    await hold.release(paymentRef);
  } catch (error) {
    released = false;
    console.error(`Releasing payment ${paymentRef} failed:`, error);
  }

  if (supaServerClient) {
    const { error } = await supaServerClient.rpc("mark_order_refunded", {
      p_order_id: orderId,
      p_amount_refunded: 0,
      p_full: true,
      p_refund_ref: `hold released: ${reason}`,
      p_cancel_bookings: true,
    });
    if (error) console.error(`Restocking released order ${orderId} failed:`, error);
    const { data: order } = await supaServerClient.from("orders").select("metadata").eq("id", orderId).maybeSingle();
    await supaServerClient
      .from("orders")
      .update({ metadata: { ...(order?.metadata ?? {}), payment_released: reason, payment_released_at: new Date().toISOString() } })
      .eq("id", orderId);
  }

  const items = soldOutLines(shortfalls);
  if (customerEmail) {
    const bodyHtml =
      (reason === "sold_out"
        ? paragraph("Sorry, while you were paying, the last of these sold out:") +
          paragraph(items.map((line) => escapeHtml(line)).join("<br>"))
        : paragraph(reason === "country" ? `Sorry, we couldn't complete your order. ${DOWNLOAD_COUNTRY_MESSAGE}` : "Sorry, we couldn't complete your payment.")) +
      paragraph(
        released
          ? "We have cancelled your order and released the amount reserved on your card, so you have not been charged. Depending on your bank, the reservation can take a few days to disappear from your statement."
          : "We have cancelled your order and will make sure you are not charged. If an amount still shows on your card after a few days, reply to this email."
      );
    await sendMail(
      customerEmail,
      `Order ${orderNumber} cancelled: you have not been charged`,
      emailLayout({ preheader: "Your order was cancelled and you have not been charged.", title: "Order cancelled", bodyHtml }),
      `Your order ${orderNumber} was cancelled and you have not been charged.\n${items.join("\n")}`
    );
  }

  const adminLines = [
    `Order ${orderNumber} was cancelled because ${ADMIN_REASON[reason].because}.`,
    ...items,
    released
      ? "The card reservation was released, so the buyer was not charged. Stock was put back."
      : `Releasing the card reservation FAILED: cancel payment ${paymentRef} in the Stripe dashboard.`,
  ];
  await sendMail(
    ADMIN_EMAIL,
    `Order ${orderNumber} cancelled: ${ADMIN_REASON[reason].subject}`,
    emailLayout({
      preheader: adminLines[0],
      title: "Order cancelled",
      bodyHtml: adminLines.map((line) => paragraph(escapeHtml(line))).join(""),
      button: { label: "Open order", href: `${SITE_URL}/admin/orders/${orderId}` },
    }),
    adminLines.join("\n")
  );
}
