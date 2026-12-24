// Stock limits for the cart, kept pure so they can be tested without a
// browser (see stock.test.ts). The server checks stock again at payment;
// this only stops the cart from offering more than there is.

interface StockedItem {
  id: string | number;
  quantity?: number;
  stock?: number | null;
}

/** Units in stock, or Infinity when the product has no stock figure */
export function stockLimit(stock: number | null | undefined): number {
  return typeof stock === "number" && Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : Infinity;
}

/** Quantity of this product already in the cart */
export function quantityInCart(cartItems: StockedItem[] | null | undefined, id: string | number): number {
  return (cartItems || []).find((item) => item.id === id)?.quantity ?? 0;
}

/**
 * How many of `wanted` can still go in the cart: never more than the units in
 * stock minus what the cart already holds, never below 0.
 */
export function addableQuantity(stock: number | null | undefined, inCart: number, wanted: number): number {
  const room = stockLimit(stock) - Math.max(0, inCart);
  const want = Number.isFinite(wanted) ? Math.max(0, Math.floor(wanted)) : 0;
  return Math.max(0, Math.min(want, room));
}

/** A cart quantity kept at or below the units in stock (and at least 1) */
export function capAtStock(quantity: number, stock: number | null | undefined): number {
  return Math.max(1, Math.min(quantity, stockLimit(stock)));
}

/** True when the + button should stop */
export function atStockLimit(quantity: number, stock: number | null | undefined): boolean {
  return quantity >= stockLimit(stock);
}

/** The − button stops at 1: the bin button removes an item, never a quantity of 0 */
export const MIN_CART_QUANTITY = 1;

export function atMinimumQuantity(quantity: number): boolean {
  return !Number.isFinite(quantity) || quantity <= MIN_CART_QUANTITY;
}
