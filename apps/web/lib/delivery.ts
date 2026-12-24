/**
 * Delivery options and the rule for charging them. Used by the server
 * (lib/server/pricing.ts) and the cart/checkout pages, so nothing here
 * touches the database.
 */

export interface DeliveryOption {
  id: string;
  name: string;
  description: string;
  deliveryPrice: number;
}

export const deliveryOptions: DeliveryOption[] = [
  { id: "dhl", name: "DHL", description: "DHL delivery service", deliveryPrice: 5.0 },
  { id: "hermes", name: "Hermes", description: "Hermes delivery service", deliveryPrice: 4.5 },
  { id: "ups", name: "UPS", description: "UPS delivery service", deliveryPrice: 6.0 },
];

/** Shown when a cart with something to ship has no delivery option */
export const DELIVERY_REQUIRED_MESSAGE = "Please choose a delivery option for your order.";

export type DeliveryCharge =
  | { ok: true; price: number }
  | { ok: false; reason: "missing" | "unknown" };

/**
 * What delivery costs for a cart. A cart with something to ship must name a
 * known option: a missing one is refused, never priced as free. A cart of
 * downloads only ships nothing and costs nothing, whatever was sent.
 */
export function deliveryCharge(
  deliveryOptionId: string | null | undefined,
  needsDelivery: boolean
): DeliveryCharge {
  if (!needsDelivery) return { ok: true, price: 0 };
  if (!deliveryOptionId) return { ok: false, reason: "missing" };
  const option = deliveryOptions.find((o) => o.id === deliveryOptionId);
  if (!option) return { ok: false, reason: "unknown" };
  return { ok: true, price: option.deliveryPrice };
}
