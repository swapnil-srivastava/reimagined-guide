import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { supaServerClient } from '../../supa-server-client';
import { parseReceiptQuery, receiptFromOrder, receiptFromStripeSession, Receipt } from '../../lib/receipt';

// Read once by the success page (no polling). The Stripe session id or PayPal
// order id in the success URL is the key: only the buyer has it. Returns the
// order number, item names, quantities and totals only; never the email or address.

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const RECEIPT_SELECT = 'id, total, payment_method, metadata, order_items(name, quantity, price, product_id, products(name))';

export default async function handler(req: NextApiRequest, res: NextApiResponse<Receipt | { message: string }>) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'private, no-store');

  const lookup = parseReceiptQuery(req.query);
  if (!lookup) return res.status(404).json({ message: 'No order found' });
  if (!supaServerClient) return res.status(500).json({ message: 'Orders are not available right now' });

  try {
    if (lookup.provider === 'paypal') {
      // Saved by /api/paypal-capture before the buyer is sent here
      const { data } = await supaServerClient
        .from('orders')
        .select(RECEIPT_SELECT)
        .eq('payment_method', 'paypal')
        .eq('metadata->>paypal_order_id', lookup.id)
        .maybeSingle();
      if (!data) return res.status(404).json({ message: 'No order found' });
      return res.status(200).json(receiptFromOrder(data as any));
    }

    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.retrieve(lookup.id, { expand: ['line_items'] });
    } catch {
      return res.status(404).json({ message: 'No order found' });
    }

    // The webhook saves the order by payment intent (or session id when there is none)
    const key = (session.payment_intent as string | null) || session.id;
    const { data } = await supaServerClient
      .from('orders')
      .select(RECEIPT_SELECT)
      .eq('payment_intent_id', key)
      .maybeSingle();
    if (data) return res.status(200).json(receiptFromOrder(data as any));

    // Paid a moment ago: the webhook may not have saved the order yet
    return res.status(200).json(receiptFromStripeSession(session, null));
  } catch (error) {
    console.error('order-receipt failed', error);
    return res.status(500).json({ message: 'Could not load the order' });
  }
}
