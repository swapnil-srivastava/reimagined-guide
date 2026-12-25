// pages/api/checkout.ts
import { downloadCountryRefusal } from '../../lib/downloadCountries';
import { VAT_MODE, isTestKey, paymentTaxNote } from '../../lib/shopMode';
import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { OrderType } from '../../types/stripe';
import { getAuthedRequest } from '../../lib/server/supabase-user';
import {
  CURRENCY,
  SERVICE_PACKAGES,
  PricingError,
  WAIVER_REQUIRED_MESSAGE,
  parseCartItems,
  priceCart,
} from '../../lib/server/pricing';
import { PromoError, findPromo } from '../../lib/server/promo';
import { absoluteImage } from '../../lib/product/view';
import { deliveryRefusal, addressToMetadata, parseDeliveryAddress } from '../../lib/shippingAddress';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

/**
 * Creates a Stripe Checkout session. Every amount comes from the server:
 * - service packages: `priceId`, which must be one of SERVICE_PACKAGES
 * - cart / Buy now: `items` as [{ id, quantity }] priced from the products
 *   table, plus `deliveryOptionId` and `shippingAddress`, both required when
 *   something ships (the address goes to the webhook in metadata)
 * The buyer is read from the `Authorization: Bearer <jwt>` header, never from the body.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    const { priceId, items, deliveryOptionId, shippingAddress, promoCode, withdrawalWaiver, downloadCountry } = req.body || {};

    // A Buy now from the shop works without signing in, but a token that is
    // sent must be valid, so nobody can attach an order to another account
    let user = null;
    if (req.headers.authorization) {
      const authed = await getAuthedRequest(req);
      if (!authed) {
        return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
      }
      user = authed.user;
    }

    const currency = CURRENCY.toLowerCase();
    let line_items: Stripe.Checkout.SessionCreateParams.LineItem[];
    let order_type: OrderType;
    const metadata: Record<string, string> = {};
    let shippingOptions: Stripe.Checkout.SessionCreateParams.ShippingOption[] | undefined;

    if (priceId !== undefined) {
      const servicePackage = SERVICE_PACKAGES[priceId];
      if (!servicePackage) {
        return res.status(400).json({ message: 'Unknown package' });
      }
      if (!user) {
        return res.status(401).json({ message: 'Please sign in to book this package' });
      }
      order_type = 'service_package';
      line_items = [{ price: priceId, quantity: 1 }];
      metadata.package_name = servicePackage.name;
      metadata.package_description = servicePackage.description;
      metadata.package_id = servicePackage.package_id;
    } else if (items !== undefined) {
      const cart = await priceCart(parseCartItems(items), deliveryOptionId);
      // EU rule for digital content: the buyer agrees that delivery starts
      // now and gives up the 14-day withdrawal right. Saved on the order.
      if (cart.hasDigital) {
        if (withdrawalWaiver !== true) {
          return res.status(400).json({ message: WAIVER_REQUIRED_MESSAGE });
        }
        // Tax on a download depends on where the buyer lives. The webhook
        // compares this with the card's billing country before taking the money.
        const refusal = downloadCountryRefusal(downloadCountry);
        if (refusal) {
          return res.status(400).json({ message: refusal });
        }
        metadata.download_country = downloadCountry;
        metadata.has_digital = 'true';
        metadata.withdrawal_waiver = new Date().toISOString();
      }
      // Something to ship needs somewhere to ship it. The webhook saves the
      // address on the order.
      if (cart.ships) {
        const address = parseDeliveryAddress(shippingAddress);
        if (!address) {
          return res.status(400).json({ message: deliveryRefusal(shippingAddress) });
        }
        Object.assign(metadata, addressToMetadata(address));
      }
      order_type = 'cart';
      line_items = cart.items.map((item) => ({
        price_data: {
          currency,
          product_data: {
            name: item.name,
            ...(item.description ? { description: item.description } : {}),
            images: absoluteImage(item.image_url),
            // The webhook copies this into order_items.product_id
            metadata: { product_id: item.product_id },
          },
          unit_amount: Math.round(item.price * 100),
        },
        quantity: item.quantity,
      }));

      // Delivery goes as a Stripe shipping rate, not a line item, so promo
      // codes never discount postage (shop audit S12). The webhook saves it as
      // the order's Delivery row from session.shipping_cost.
      if (cart.delivery > 0) {
        shippingOptions = [{
          shipping_rate_data: {
            type: 'fixed_amount',
            display_name: 'Delivery',
            fixed_amount: { amount: Math.round(cart.delivery * 100), currency },
          },
        }];
      }
    } else {
      return res.status(400).json({ message: 'Invalid request: provide priceId or items' });
    }

    metadata.user_id = user?.id || '';
    metadata.order_type = order_type;
    metadata.is_anonymous = String(Boolean(user?.is_anonymous));

    const taxNote = paymentTaxNote(VAT_MODE, isTestKey(process.env.STRIPE_SECRET_KEY));
    const sessionOptions: Stripe.Checkout.SessionCreateParams = {
      metadata,
      payment_method_types: ['card'],
      line_items,
      ...(shippingOptions ? { shipping_options: shippingOptions } : {}),
      // Shop carts: the card is only reserved here; the webhook takes the money
      // once stock is confirmed, or releases it if an item sold out meanwhile
      // (shop audit S18). Service packages are charged straight away.
      ...(order_type === 'cart' ? { payment_intent_data: { capture_method: 'manual' as const } } : {}),
      mode: 'payment',
      // Stripe asks for the card's country by itself. Only the full address shows
      // a Canadian province, and Saskatchewan has to be told apart.
      ...(metadata.download_country?.startsWith('CA-') ? { billing_address_collection: 'required' as const } : {}),
      // Codes are made in the Stripe dashboard (Products → Coupons). The
      // webhook saves the discount and code on the order.
      allow_promotion_codes: true,
      // VAT is never a separate line: prices are final (lib/shopMode.ts)
      ...(taxNote ? { custom_text: { submit: { message: taxNote } } } : {}),
      // ?download=1 makes the success page say the download link is on its way by email
      success_url: `${req.headers.origin}/success?session_id={CHECKOUT_SESSION_ID}${metadata.has_digital === 'true' ? '&download=1' : ''}`,
      cancel_url: `${req.headers.origin}/cancel`,
    };

    // A code entered on the website comes pre-applied. Stripe allows either
    // that or its own code box, not both.
    if (promoCode) {
      const promo = await findPromo(stripe, promoCode);
      sessionOptions.discounts = [{ promotion_code: promo.id }];
      delete sessionOptions.allow_promotion_codes;
    }

    if (user?.email) {
      sessionOptions.customer_email = user.email;
    }

    const session = await stripe.checkout.sessions.create(sessionOptions);
    res.status(200).json({ id: session.id, url: session.url });
  } catch (error: any) {
    if (error instanceof PricingError || error instanceof PromoError) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Error creating checkout session:", error);
    res.status(500).json({ message: error.message });
  }
}
