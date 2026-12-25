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

// Canada is sold to by province, saved as "CA-ON": Saskatchewan (CA-SK) taxes a
// foreign seller from the first sale, the other provinces have a turnover limit.
export const CANADA = "CA";
export const CANADIAN_PROVINCES: readonly { code: string; name: string; fr?: string }[] = [
  { code: "AB", name: "Alberta" },
  { code: "BC", name: "British Columbia", fr: "Colombie-Britannique" },
  { code: "MB", name: "Manitoba" },
  { code: "NB", name: "New Brunswick", fr: "Nouveau-Brunswick" },
  { code: "NL", name: "Newfoundland and Labrador", fr: "Terre-Neuve-et-Labrador" },
  { code: "NT", name: "Northwest Territories", fr: "Territoires du Nord-Ouest" },
  { code: "NS", name: "Nova Scotia", fr: "Nouvelle-Écosse" },
  { code: "NU", name: "Nunavut" },
  { code: "ON", name: "Ontario" },
  { code: "PE", name: "Prince Edward Island", fr: "Île-du-Prince-Édouard" },
  { code: "QC", name: "Quebec", fr: "Québec" },
  { code: "YT", name: "Yukon" },
];

/** The entries of the country list */
export const DOWNLOAD_COUNTRIES: readonly string[] = [...EU, ...OUTSIDE_EU, CANADA];

/** What the payment APIs accept: a country, or a Canadian province */
const ACCEPTED = new Set([...EU, ...OUTSIDE_EU, ...CANADIAN_PROVINCES.map(({ code }) => `${CANADA}-${code}`)]);

export const DOWNLOAD_COUNTRY_REQUIRED_MESSAGE = "Please choose the country you live in.";
export const DOWNLOAD_PROVINCE_REQUIRED_MESSAGE = "Please choose the province you live in.";
export const DOWNLOAD_COUNTRY_MESSAGE =
  "We currently sell downloads to customers in the EU, Switzerland, the USA, Canada (except Saskatchewan), Australia and New Zealand only.";

export function sellsDownloadsTo(country: unknown): country is string {
  return typeof country === "string" && ACCEPTED.has(country);
}

/** Why a chosen country can't be used; null when it can */
export function downloadCountryRefusal(country: unknown): string | null {
  if (typeof country !== "string" || !country) return DOWNLOAD_COUNTRY_REQUIRED_MESSAGE;
  if (country === CANADA) return DOWNLOAD_PROVINCE_REQUIRED_MESSAGE;
  return sellsDownloadsTo(country) ? null : DOWNLOAD_COUNTRY_MESSAGE;
}

/** The parts of a billing address, as Stripe names them, that decide the tax */
export interface BillingPlace {
  country?: string | null;
  state?: string | null;
  postal_code?: string | null;
}

/**
 * The payment provider's billing address is somewhere downloads are not sold.
 * No country from the provider means there is nothing to contradict the choice
 * made on the website. Postcodes in Saskatchewan, and only there, start with S.
 */
export function billingPlaceRefused(place: BillingPlace | null | undefined): boolean {
  if (!place?.country) return false;
  if (place.country !== CANADA) return !sellsDownloadsTo(place.country);
  return /^(sk|saskatchewan)$/i.test(place.state?.trim() ?? "") || /^s/i.test(place.postal_code?.trim() ?? "");
}
