// Browser storage for a guest's cart (shop audit S6). It lives in
// sessionStorage, so it ends with the tab, and only exists once something is
// in the cart. Storage can be blocked: every call then does nothing.
import { CartLine, HANDOFF_MAX_AGE_MS, parseTabCart, TabCart } from "./savedCart";

const TAB_KEY = "guest-cart";
const HANDOFF_KEY = "guest-cart-handoff";
const CHECKOUT_KEY = "cart-checkout";

function attempt<T>(run: () => T, fallback: T): T {
  try {
    return run();
  } catch {
    return fallback;
  }
}

function newCartId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Only for browsers without randomUUID: same shape, same randomness
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** The tab's guest cart. One that is too old is deleted here. */
export function readTabCart(): TabCart | null {
  return attempt(() => {
    const cart = parseTabCart(sessionStorage.getItem(TAB_KEY), Date.now());
    if (!cart) sessionStorage.removeItem(TAB_KEY);
    return cart;
  }, null);
}

export function writeTabCart(lines: CartLine[]): void {
  if (lines.length === 0) {
    clearGuestCart();
    return;
  }
  attempt(() => {
    const cart: TabCart = { cartId: readTabCart()?.cartId ?? newCartId(), lines, at: Date.now() };
    sessionStorage.setItem(TAB_KEY, JSON.stringify(cart));
    // A sign-in link was already asked for: it should bring the cart as it is now
    const handoff = readHandoff();
    if (handoff?.cartId === cart.cartId) {
      localStorage.setItem(HANDOFF_KEY, JSON.stringify({ ...cart, at: handoff.at }));
    }
  }, undefined);
}

export function clearGuestCart(): void {
  attempt(() => sessionStorage.removeItem(TAB_KEY), undefined);
  attempt(() => localStorage.removeItem(HANDOFF_KEY), undefined);
}

/**
 * Call when a sign-in email is sent. Its link opens a new tab, which can't see
 * this tab's cart, so a copy waits in localStorage: at most an hour, and
 * deleted as soon as the customer is signed in.
 */
export function handOffCartToEmailLink(): void {
  attempt(() => {
    const cart = readTabCart();
    if (cart) localStorage.setItem(HANDOFF_KEY, JSON.stringify({ ...cart, at: Date.now() }));
  }, undefined);
}

export function readHandoff(): TabCart | null {
  return attempt(() => {
    const cart = parseTabCart(localStorage.getItem(HANDOFF_KEY), Date.now(), HANDOFF_MAX_AGE_MS);
    if (!cart) localStorage.removeItem(HANDOFF_KEY);
    return cart;
  }, null);
}

/** Remembers which Stripe payment is for the cart, so paying for something else never empties it */
export function rememberCartCheckout(sessionId: string): void {
  attempt(() => sessionStorage.setItem(CHECKOUT_KEY, sessionId), undefined);
}

/** True once, for the payment that was started from the cart */
export function takeCartCheckout(sessionId: string): boolean {
  return attempt(() => {
    if (sessionStorage.getItem(CHECKOUT_KEY) !== sessionId) return false;
    sessionStorage.removeItem(CHECKOUT_KEY);
    return true;
  }, false);
}
