import Stripe from "stripe";
import { refundPaypalCapture } from "./paypal";

// Our own interface for sending money back, so a payment provider can be
// swapped without touching the order code (third-party-adapter rule).

export interface RefundRequest {
  /** orders.payment_intent_id: Stripe payment intent or PayPal capture id */
  paymentRef: string;
  /** In euros */
  amount: number;
  /** The same key never refunds twice, even if the call is retried */
  idempotencyKey: string;
  /** Shown to the buyer where the provider supports it */
  note: string;
}

export interface PaymentRefunder {
  refund(request: RefundRequest): Promise<{ id: string }>;
}

const stripeRefunder: PaymentRefunder = {
  async refund({ paymentRef, amount, idempotencyKey, note }) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
    const stripe = new Stripe(key);
    const refund = await stripe.refunds.create(
      {
        payment_intent: paymentRef,
        amount: Math.round(amount * 100),
        reason: "requested_by_customer",
        metadata: { note: note.slice(0, 500) },
      },
      { idempotencyKey }
    );
    return { id: refund.id };
  },
};

const paypalRefunder: PaymentRefunder = {
  async refund({ paymentRef, amount, idempotencyKey, note }) {
    const refund = await refundPaypalCapture(paymentRef, amount, idempotencyKey, note);
    return { id: refund.id };
  },
};

/** orders.payment_method → the provider that took the money */
export function refunderFor(paymentMethod: string | null): PaymentRefunder | null {
  if (paymentMethod === "stripe") return stripeRefunder;
  if (paymentMethod === "paypal") return paypalRefunder;
  return null;
}
