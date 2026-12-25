// What is kept of a cart between page loads (shop audit S6): product ids and
// quantities, nothing else. Pure, so it can be tested without a browser; the
// browser storage itself is in cartStorage.ts and the syncing in CartSync.

export interface CartLine {
  id: string;
  quantity: number;
}

/** A guest's cart in the browser tab. The id stops it being added twice at sign-in. */
export interface TabCart {
  cartId: string;
  lines: CartLine[];
  /** Last change, ms since epoch */
  at: number;
}

/** A guest cart nobody touched for this long is deleted */
export const TAB_CART_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** A sign-in link opens a new tab, which must be able to pick the cart up */
export const HANDOFF_MAX_AGE_MS = 60 * 60 * 1000;
const MAX_LINES = 50;
const MAX_QUANTITY = 999;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only valid lines, one per product, in the order they were added */
export function cleanLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const lines: CartLine[] = [];
  value.forEach((entry) => {
    const id = entry?.id;
    const quantity = Math.floor(Number(entry?.quantity));
    if (typeof id !== "string" || !UUID.test(id) || !(quantity >= 1)) return;
    const existing = lines.find((line) => line.id === id);
    if (existing) existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + quantity);
    else if (lines.length < MAX_LINES) lines.push({ id, quantity: Math.min(MAX_QUANTITY, quantity) });
  });
  return lines;
}

export function sameLines(a: CartLine[], b: CartLine[]): boolean {
  return a.length === b.length && a.every((line) => b.some((other) => other.id === line.id && other.quantity === line.quantity));
}

/** What was put in the cart between two moments (removals are not additions) */
export function addedSince(before: CartLine[], now: CartLine[]): CartLine[] {
  return now
    .map((line) => ({ id: line.id, quantity: line.quantity - (before.find((old) => old.id === line.id)?.quantity ?? 0) }))
    .filter((line) => line.quantity > 0);
}

/** Reads a stored guest cart; null when missing, broken, empty or too old */
export function parseTabCart(raw: string | null, now: number, maxAge = TAB_CART_MAX_AGE_MS): TabCart | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    const lines = cleanLines(value?.lines);
    if (typeof value?.cartId !== "string" || !UUID.test(value.cartId) || typeof value?.at !== "number") return null;
    if (lines.length === 0 || now - value.at >= maxAge || value.at > now + 60_000) return null;
    return { cartId: value.cartId, lines, at: value.at };
  } catch {
    return null;
  }
}

interface StockedProduct {
  id: string;
  name: string;
  stock?: number | null;
  kind?: string | null;
  hidden?: boolean | null;
}

export interface RestoredCart<P> {
  items: (P & { quantity: number })[];
  /** Products that sold out or left the shop since */
  gone: string[];
  /** Products with fewer in stock than the cart held */
  reduced: { name: string; quantity: number }[];
}

/** Turns stored lines back into cart items with today's prices and stock */
export function restoreCart<P extends StockedProduct>(lines: CartLine[], products: P[]): RestoredCart<P> {
  const result: RestoredCart<P> = { items: [], gone: [], reduced: [] };
  lines.forEach((line) => {
    const product = products.find((candidate) => candidate.id === line.id);
    // Deleted from the shop: there is no name left to show
    if (!product) return;
    const stock = typeof product.stock === "number" ? Math.max(0, Math.floor(product.stock)) : Infinity;
    if (stock === 0 || product.hidden) {
      result.gone.push(product.name);
      return;
    }
    // A download is bought once, however many carts it was in
    const wanted = product.kind === "digital" ? 1 : line.quantity;
    const quantity = Math.min(wanted, stock);
    if (quantity < wanted) result.reduced.push({ name: product.name, quantity });
    result.items.push({ ...product, quantity });
  });
  return result;
}
