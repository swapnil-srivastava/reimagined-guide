// Two shop-wide facts, each decided in one place (shop audit S8):
// - Is this a test shop? Read from the Stripe key, so the "test shop" message
//   goes away by itself once live keys are set.
// - How is VAT handled? Shown prices are always final; nothing is added at
//   checkout. "none" = Kleinunternehmer (§ 19 UStG, no VAT charged), the
//   default. "included" = the price contains 19% VAT. To switch, set
//   NEXT_PUBLIC_SHOP_VAT=included in Vercel and redeploy.

export type VatMode = "none" | "included";

export const VAT_RATE = 0.19;

export const parseVatMode = (value: string | undefined): VatMode =>
  value?.trim().toLowerCase() === "included" ? "included" : "none";

/** Anything but a live key means no real money can be taken */
export const isTestKey = (key: string | undefined): boolean => !/^(pk|sk|rk)_live_/.test(key?.trim() ?? "");

/** The VAT inside a price that already contains it, in euros */
export const vatInside = (gross: number): number => Math.round((gross - gross / (1 + VAT_RATE)) * 100) / 100;

/** One line for the Stripe and PayPal payment pages; null in a test shop without VAT, where § 19 doesn't apply yet */
export function paymentTaxNote(vat: VatMode, test: boolean): string | null {
  if (vat === "included") return "Prices include 19% VAT.";
  return test ? null : "No VAT is charged (small business, § 19 UStG).";
}

export const VAT_MODE = parseVatMode(process.env.NEXT_PUBLIC_SHOP_VAT);
export const TEST_SHOP = isTestKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
