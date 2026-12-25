// Small pure helpers for the product page and the quick view, kept here so
// they can be tested without a browser (see view.test.ts).

/** Hidden products (products.hidden) stay out of the shop; past orders keep them */
export const inShop = (product: { hidden?: boolean | null }): boolean => product.hidden !== true;

/**
 * Pictures kept in this site's public folder ("/shop/mug.webp") need a full
 * address before Stripe accepts them. Anything else that isn't https is left out.
 */
export function absoluteImage(url: string | null | undefined): string[] {
  if (!url) return [];
  if (/^\/(?!\/)/.test(url)) return [`https://swapnilsrivastava.eu${url}`];
  return /^https?:\/\//i.test(url) ? [url] : [];
}

export type StockStatus = "in" | "low" | "out";

export interface ProductStock {
  status: StockStatus;
  /** Units that can be bought now, never below 0 */
  available: number;
  /** Width of the stock bar, 0-100 (one point per unit, capped at 100) */
  percent: number;
}

/** products.low_stock_threshold defaults to 5 in the database */
const DEFAULT_LOW_STOCK = 5;

export function productStock(
  stock: number | null | undefined,
  lowStockThreshold: number = DEFAULT_LOW_STOCK
): ProductStock {
  const available = typeof stock === "number" && stock > 0 ? Math.floor(stock) : 0;
  if (available === 0) return { status: "out", available: 0, percent: 0 };
  return {
    status: available <= lowStockThreshold ? "low" : "in",
    available,
    percent: Math.min(100, available),
  };
}

/** Keeps a chosen quantity between 1 and the units in stock */
export function clampQuantity(quantity: number, available: number): number {
  const q = Number.isFinite(quantity) ? Math.floor(quantity) : 1;
  const max = Math.max(1, Math.floor(available));
  return Math.min(Math.max(1, q), max);
}

export function isCloseKey(key: string): boolean {
  return key === "Escape" || key === "Esc";
}

/**
 * Focus trap for a dialog. Given the index of the focused element among the
 * dialog's focusable elements (-1 if focus is outside), returns the index to
 * move focus to, or null to let the browser handle Tab normally.
 */
export function nextFocusIndex(current: number, count: number, shift: boolean): number | null {
  if (count <= 0) return null;
  if (current < 0) return shift ? count - 1 : 0;
  if (!shift && current === count - 1) return 0;
  if (shift && current === 0) return count - 1;
  return null;
}
