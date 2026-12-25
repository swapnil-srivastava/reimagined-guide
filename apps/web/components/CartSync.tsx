import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useIntl } from "react-intl";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import type { Session } from "@supabase/supabase-js";
import { supaClient } from "../supa-client";
import { RootState } from "../lib/interfaces/interface";
import { cartClear, cartRestore } from "../redux/actions/actions";
import { addedSince, CartLine, cleanLines, restoreCart, sameLines, TAB_CART_MAX_AGE_MS } from "../lib/cart/savedCart";
import { clearGuestCart, readHandoff, readTabCart, writeTabCart } from "../lib/cart/cartStorage";

const SAVE_DELAY_MS = 400;
// Coming back to the tab reads the saved cart again, at most this often
const REFRESH_EVERY_MS = 30_000;

// loading: don't store anything yet, the stored cart isn't in the page
// tab:     guest (or saved carts unavailable), kept in this browser tab
// account: signed in, kept in Supabase
// off:     the stored cart couldn't be shown; leave it alone and try again later
type Mode = "loading" | "tab" | "account" | "off";

/** The customer whose account keeps the cart; guests and anonymous users have none */
const accountOf = (session: Session | null): string | null =>
  session?.user && !session.user.is_anonymous ? session.user.id : null;

/** Tab cart plus the copy an emailed sign-in link brings along, added to the saved cart */
async function loadAccountCart(userId: string): Promise<{ lines: CartLine[]; at: string | null }> {
  const tab = readTabCart();
  const handoff = readHandoff();
  let result: { items: unknown; updated_at: string } | null = null;

  for (const cart of [tab, handoff?.cartId === tab?.cartId ? null : handoff]) {
    if (!cart) continue;
    // Adding the same guest cart twice changes nothing (see the migration)
    const { data, error } = await supaClient.rpc("merge_guest_cart", { p_cart_id: cart.cartId, p_items: cart.lines as any });
    if (error) throw error;
    result = data?.[0] ?? null;
  }
  if (!result) return readAccountCart(userId);
  clearGuestCart();
  return { lines: cleanLines(result.items), at: result.updated_at };
}

async function readAccountCart(userId: string): Promise<{ lines: CartLine[]; at: string | null }> {
  const { data, error } = await supaClient.from("saved_carts").select("items, updated_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return { lines: cleanLines(data?.items), at: data?.updated_at ?? null };
}

async function loadProducts(lines: CartLine[]) {
  if (lines.length === 0) return [];
  const { data, error } = await supaClient.from("products").select("*").in("id", lines.map((line) => line.id));
  if (error) throw error;
  return data ?? [];
}

/**
 * Keeps the cart between page loads (shop audit S6): guests in this browser
 * tab, signed-in customers in their account. Shows nothing itself.
 */
export default function CartSync() {
  const dispatch = useDispatch();
  const intl = useIntl();
  const router = useRouter();
  const cartItems = useSelector((state: RootState) => state.cart.cartItems);
  // undefined until Supabase has read the session
  const [account, setAccount] = useState<string | null | undefined>(undefined);

  // _app creates a new store on every render, so code that waited for the
  // network must use the current dispatch and cart, not the ones it started with
  const live = useRef({ dispatch, intl, cartItems, path: router.pathname });
  live.current = { dispatch, intl, cartItems, path: router.pathname };

  const mode = useRef<Mode>("loading");
  // The cart as it is stored right now; anything else in the page is unsaved
  const known = useRef<CartLine[]>([]);
  const knownAt = useRef<string | null>(null);
  const touchedAt = useRef(0);
  const readAt = useRef(0);
  const owner = useRef<string | null | undefined>(undefined);
  // Goes up when the owner changes, so late answers for the previous one are dropped
  const run = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef(false);

  const pageLines = () => cleanLines(live.current.cartItems);

  const cancelSave = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
  };

  const show = (lines: CartLine[], products: any[]) => {
    const cart = restoreCart(lines, products);
    live.current.dispatch(cartRestore(cart.items));
    const { intl } = live.current;
    cart.gone.forEach((name) =>
      toast(intl.formatMessage({ id: "cart-restored-sold-out", description: "Toast: a product in the kept cart sold out or left the shop meanwhile", defaultMessage: "{name} is no longer available, so we took it out of your cart." }, { name }), { icon: "ℹ️", duration: 6000 })
    );
    cart.reduced.forEach(({ name, quantity }) =>
      toast(intl.formatMessage({ id: "cart-restored-reduced", description: "Toast: the kept cart held more than there is in stock", defaultMessage: "Only {quantity} of {name} in stock, so your cart now has {quantity}." }, { name, quantity }), { icon: "ℹ️", duration: 6000 })
    );
  };

  const load = async (userId: string | null) => {
    const current = ++run.current;
    cancelSave();
    mode.current = "loading";
    const before = known.current;
    let next: Mode = "tab";
    let lines: CartLine[] = [];
    let at: string | null = null;

    if (userId) {
      try {
        ({ lines, at } = await loadAccountCart(userId));
        next = "account";
      } catch (error) {
        // e.g. the migration isn't applied yet: the cart still works, in this tab
        console.error("Saved cart unavailable, keeping the cart in this tab:", error);
      }
      if (current !== run.current) return;
    }
    if (next === "tab") {
      const tab = readTabCart();
      lines = tab?.lines ?? [];
      touchedAt.current = tab?.at ?? Date.now();
    }

    try {
      const products = await loadProducts(lines);
      if (current !== run.current) return;
      // Put in the cart while this was loading
      const added = addedSince(before, pageLines());
      known.current = lines;
      knownAt.current = at;
      readAt.current = Date.now();
      mode.current = next;
      show(cleanLines([...lines, ...added]), [...products, ...live.current.cartItems]);
    } catch (error) {
      if (current !== run.current) return;
      console.error("Could not restore the cart:", error);
      mode.current = "off";
      live.current.dispatch(cartRestore(null));
    }
  };

  const save = async () => {
    cancelSave();
    if (mode.current !== "account" || saving.current) return;
    const lines = pageLines();
    if (sameLines(lines, known.current)) return;
    const current = run.current;
    saving.current = true;
    const { data, error } = await supaClient.rpc("save_cart", { p_items: lines as any });
    saving.current = false;
    if (current !== run.current) return;
    if (error) {
      // Tried again on the next change or when the customer returns to the tab
      console.error("Could not save the cart:", error);
      return;
    }
    known.current = lines;
    knownAt.current = data;
    // Changed again while saving
    if (!sameLines(pageLines(), lines)) save();
  };

  // Another device may have changed the cart since
  const refresh = async (userId: string) => {
    readAt.current = Date.now();
    const current = run.current;
    const before = live.current.cartItems;
    try {
      const { lines, at } = await readAccountCart(userId);
      if (at === knownAt.current) return;
      const products = await loadProducts(lines);
      if (current !== run.current || mode.current !== "account" || before !== live.current.cartItems) return;
      known.current = lines;
      knownAt.current = at;
      show(lines, products);
    } catch (error) {
      console.error("Could not refresh the cart:", error);
    }
  };

  useEffect(() => {
    let active = true;
    supaClient.auth.getSession().then(({ data: { session } }) => active && setAccount(accountOf(session)));
    // Only sets state: calling Supabase inside this callback can lock its client
    const { data: { subscription } } = supaClient.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION") setAccount(accountOf(session));
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (account === undefined) return;
    if (owner.current && owner.current !== account) {
      // Signed out (or someone else signed in): the cart stays in the account only
      cancelSave();
      clearGuestCart();
      known.current = [];
      live.current.cartItems = [];
      dispatch(cartClear());
    }
    owner.current = account;
    load(account);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  // Every change to the cart
  useEffect(() => {
    if (mode.current !== "tab" && mode.current !== "account") return;
    const lines = pageLines();
    if (sameLines(lines, known.current)) return;
    if (mode.current === "tab") {
      writeTabCart(lines);
      known.current = lines;
      touchedAt.current = Date.now();
    } else {
      cancelSave();
      saveTimer.current = setTimeout(save, SAVE_DELAY_MS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartItems]);

  // Leaving the tab saves at once; coming back checks that the cart is still current
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (saveTimer.current) save();
        return;
      }
      if (mode.current === "off") {
        load(owner.current ?? null);
      } else if (mode.current === "tab") {
        if (known.current.length > 0 && Date.now() - touchedAt.current >= TAB_CART_MAX_AGE_MS) {
          live.current.dispatch(cartClear());
        }
      } else if (mode.current === "account" && owner.current) {
        if (!sameLines(pageLines(), known.current)) save();
        // Never swap the cart under someone who is paying
        else if (live.current.path !== "/checkout" && Date.now() - readAt.current > REFRESH_EVERY_MS) refresh(owner.current);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelSave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
