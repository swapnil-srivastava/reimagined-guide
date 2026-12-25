// Where downloads are sold. Tax on a download is due in the buyer's country, so
// this lists only countries where a small shop has nothing to register for yet.
// Shared by the buy buttons and the payment APIs. The terms (section 6 in
// lib/legal) name the same countries: change them together.

const EU = [
  "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GR", "HR", "HU",
  "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK",
];

// Outside the EU a country is only added when it has a turnover limit below
// which a foreign seller does not register. The UK and India have none.
const OUTSIDE_EU = ["AU", "CH", "NZ", "US"];

export const DOWNLOAD_COUNTRIES: readonly string[] = [...EU, ...OUTSIDE_EU];

export const DOWNLOAD_COUNTRY_REQUIRED_MESSAGE = "Please choose the country you live in.";
export const DOWNLOAD_COUNTRY_MESSAGE =
  "We currently sell downloads to customers in the EU, Switzerland, the USA, Australia and New Zealand only.";

export function sellsDownloadsTo(country: unknown): country is string {
  return typeof country === "string" && DOWNLOAD_COUNTRIES.includes(country);
}

/** Why a chosen country can't be used; null when it can */
export function downloadCountryRefusal(country: unknown): string | null {
  if (typeof country !== "string" || !country) return DOWNLOAD_COUNTRY_REQUIRED_MESSAGE;
  return sellsDownloadsTo(country) ? null : DOWNLOAD_COUNTRY_MESSAGE;
}

/**
 * The payment provider's billing country contradicts the choice made on the
 * website. No country from the provider means there is nothing to contradict.
 */
export function billingCountryRefused(country: string | null | undefined): boolean {
  return Boolean(country) && !sellsDownloadsTo(country);
}
