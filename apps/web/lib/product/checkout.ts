import axios from "axios";
import { loadStripe } from "@stripe/stripe-js/pure";
import { supaClient } from "../../supa-client";

// Starts a card checkout for the given items. The server prices every item
// from the products table; a signed-in buyer is attached from their session
// token. Resolves once the browser is on its way to Stripe; throws on failure.
export async function startCheckout(
  items: { id: string | number; quantity: number }[],
  options: { withdrawalWaiver?: boolean } = {}
): Promise<void> {
  const {
    data: { session },
  } = await supaClient.auth.getSession();
  // A rejected request (e.g. a download without the waiver) throws with the server's message
  const { data } = await axios.post(
    "/api/checkout",
    { items, ...(options.withdrawalWaiver !== undefined ? { withdrawalWaiver: options.withdrawalWaiver } : {}) },
    {
      headers: {
        "Content-Type": "application/json",
        ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
    }
  );

  if (data.url) {
    window.location.assign(data.url);
    return;
  }
  const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
  await stripe?.redirectToCheckout({ sessionId: data.id });
}
