import { supaServerClient } from "../../supa-server-client";
import { TAX_RATE } from "../library";
import { inShop } from "../product/view";
import { DELIVERY_REQUIRED_MESSAGE, deliveryCharge } from "../delivery";

/**
 * Server-side prices. Checkout endpoints build every amount from here and
 * from the products table, never from numbers the browser sends.
 */

export interface ServicePackage {
  package_id: string;
  name: string;
  description: string;
}

/** The only Stripe prices a service package checkout may use */
export const SERVICE_PACKAGES: Record<string, ServicePackage> = {
  price_1PepBzRomQdDoc7IMPkYqS78: {
    package_id: "consultation_basic",
    name: "1:1 Consultation Call",
    description: "30-minute consultation session for web development needs",
  },
  price_1Pe4OYRomQdDoc7IJpfJFW8O: {
    package_id: "package_basic",
    name: "Basic Package",
    description: "Complete web development package with responsive design and basic features",
  },
  price_1Pe4S4RomQdDoc7IvoWyNYt8: {
    package_id: "package_standard",
    name: "Standard Package",
    description: "Advanced web development with custom features and SEO optimization",
  },
  price_1PepHnRomQdDoc7ILk13S3dE: {
    package_id: "package_premium",
    name: "Premium Package",
    description: "Enterprise-level web development with e-commerce, advanced SEO, and custom design",
  },
};

export const CURRENCY = "EUR";

/** What the browser may send for a cart: ids and counts, no prices */
export interface CartRequestItem {
  id: string;
  quantity: number;
}

export interface PricedItem {
  product_id: string;
  name: string;
  description: string;
  image_url: string | null;
  quantity: number;
  /** Unit price in euros, from the products table */
  price: number;
  /** A downloadable file: no stock, no delivery, always quantity 1 */
  digital: boolean;
}

export interface PricedCart {
  items: PricedItem[];
  subtotal: number;
  tax: number;
  delivery: number;
  total: number;
  /** At least one downloadable product: the buyer must waive the 14-day withdrawal right */
  hasDigital: boolean;
  /** At least one physical product: needs a delivery option and a shipping address */
  ships: boolean;
}

/** Shown when a cart with a download is sent without the withdrawal waiver */
export const WAIVER_REQUIRED_MESSAGE =
  "Please confirm that the download starts straight away and that you lose your 14-day right of withdrawal.";

/** Thrown for requests the caller can fix; the message is safe to show */
export class PricingError extends Error {}

const MAX_QUANTITY = 100;

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Reads only `id` and `quantity` from each item, so extra fields such as a
 * client-side `price` are ignored.
 */
export function parseCartItems(raw: unknown): CartRequestItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new PricingError("Your cart is empty");
  }

  const merged = new Map<string, number>();
  for (const item of raw) {
    const id = typeof item?.id === "string" ? item.id : null;
    const quantity = Number(item?.quantity);
    if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new PricingError("Invalid cart item");
    }
    merged.set(id, (merged.get(id) || 0) + quantity);
  }

  return Array.from(merged, ([id, quantity]) => ({ id, quantity }));
}

/** Prices a cart from the products table, with tax and the chosen delivery */
export async function priceCart(
  requested: CartRequestItem[],
  deliveryOptionId?: string | null
): Promise<PricedCart> {
  if (!supaServerClient) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  }

  const { data: products, error } = await supaServerClient
    .from("products")
    .select("*")
    .in(
      "id",
      requested.map((item) => item.id)
    );

  if (error) throw new Error(`Could not load products: ${error.message}`);

  const items: PricedItem[] = requested.map(({ id, quantity }) => {
    const product = products?.find((p) => p.id === id);
    if (!product || !inShop(product)) throw new PricingError("A product in your cart is no longer available");
    const digital = product.kind === "digital";
    // Downloads have a limited number of copies too (stock counts for both)
    if (product.stock < (digital ? 1 : quantity)) {
      throw new PricingError(`Only ${product.stock} of ${product.name} left in stock`);
    }
    return {
      product_id: product.id,
      name: product.name,
      description: product.description || "",
      image_url: product.image_url,
      // One copy of a file is all anyone needs
      quantity: digital ? 1 : quantity,
      price: Number(product.price),
      digital,
    };
  });
  const hasDigital = items.some((item) => item.digital);

  // Something to ship needs a delivery option: a missing one is refused, never
  // priced as free. Nothing to ship when every item is a download.
  const ships = items.some((item) => !item.digital);
  const charge = deliveryCharge(deliveryOptionId, ships);
  if (charge.ok === false) {
    throw new PricingError(charge.reason === "missing" ? DELIVERY_REQUIRED_MESSAGE : "Unknown delivery option");
  }
  const delivery = charge.price;

  const subtotal = round2(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const tax = round2(subtotal * TAX_RATE);
  const total = round2(subtotal + tax + delivery);

  return { items, subtotal, tax, delivery, total, hasDigital, ships };
}
