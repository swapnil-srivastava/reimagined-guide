// The address a parcel goes to. Shared by the cart, checkout and the payment
// APIs, so the browser and the server apply the same rules.

export interface ShippingAddress {
  address_line1: string;
  address_line2?: string;
  city: string;
  postal_code: string;
  state?: string;
  country: string;
}

// Saved on the order (orders.metadata.shipping_address)
export interface SavedShippingAddress extends ShippingAddress {
  // The buyer's name as the payment provider gives it
  name?: string;
}

export const ADDRESS_REQUIRED_MESSAGE = "Please add a delivery address for your order.";

const FIELDS: { key: keyof ShippingAddress; required: boolean; max: number }[] = [
  { key: "address_line1", required: true, max: 255 },
  { key: "address_line2", required: false, max: 255 },
  { key: "city", required: true, max: 100 },
  { key: "postal_code", required: true, max: 10 },
  { key: "state", required: false, max: 100 },
  { key: "country", required: true, max: 100 },
];

// Where parcels go for now. Each country lists the names a customer may type
// (any site language or the ISO code) and its postcode format. To deliver to
// another country, add it here and to the delivery section of lib/legal.
const DELIVERY_COUNTRIES = [
  {
    names: ["germany", "deutschland", "allemagne", "जर्मनी", "de", "bundesrepublik deutschland", "federal republic of germany"],
    postcode: /^\d{5}$/,
  },
];
export const DELIVERY_COUNTRY_MESSAGE = "We currently deliver to addresses in Germany only.";

// Any country's postcode: 3 to 10 letters, digits, spaces or hyphens with a
// digit. Used to read saved addresses and orders, which can be from abroad.
const POSTCODE = /^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/;
export const isValidPostcode = (value: string) => POSTCODE.test(value) && /\d/.test(value);

const HAS_LETTER = /\p{L}/u;

export type AddressField = "address_line1" | "city" | "postal_code" | "country";

/**
 * The required fields that are missing or not valid yet, in form order.
 * Empty means the address can be used.
 */
export function addressProblems(raw: unknown): AddressField[] {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const text = (key: string) => (typeof source[key] === "string" ? (source[key] as string).trim() : "");
  const problems: AddressField[] = [];
  if (text("address_line1").length < 2) problems.push("address_line1");
  if (!isValidPostcode(text("postal_code"))) problems.push("postal_code");
  const city = text("city");
  if (city.length < 2 || !HAS_LETTER.test(city)) problems.push("city");
  const country = text("country");
  if (country.length < 2 || !HAS_LETTER.test(country)) problems.push("country");
  return problems;
}

/**
 * Returns a clean copy of the address, or null when a required field is
 * missing or not valid (see addressProblems) or a field is too long.
 */
export function parseShippingAddress(raw: unknown): ShippingAddress | null {
  if (!raw || typeof raw !== "object") return null;
  if (addressProblems(raw).length > 0) return null;
  const source = raw as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const { key, max } of FIELDS) {
    const value = source[key];
    const text = typeof value === "string" ? value.trim() : "";
    if (text.length > max) return null;
    if (text) out[key] = text;
  }
  return out as unknown as ShippingAddress;
}

const deliveryCountry = (country: unknown) => {
  const name = typeof country === "string" ? country.normalize("NFC").trim().toLowerCase() : "";
  return DELIVERY_COUNTRIES.find(({ names }) => names.includes(name));
};

/** Like addressProblems, for a new order: the country must be one we deliver to. */
export function deliveryProblems(raw: unknown): AddressField[] {
  const problems = addressProblems(raw);
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const country = deliveryCountry(source.country);
  if (!country) return problems.includes("country") ? problems : [...problems, "country"];
  if (problems.includes("postal_code") || country.postcode.test(String(source.postal_code).trim())) return problems;
  return FIELDS.map(({ key }) => key as AddressField).filter((key) => key === "postal_code" || problems.includes(key));
}

/** The clean address for a new order, or null when we can't deliver to it. */
export function parseDeliveryAddress(raw: unknown): ShippingAddress | null {
  return deliveryProblems(raw).length > 0 ? null : parseShippingAddress(raw);
}

/** Why the server refuses an address: it is incomplete, or in a country we don't deliver to. */
export function deliveryRefusal(raw: unknown): string {
  return parseShippingAddress(raw) && deliveryProblems(raw).includes("country") ? DELIVERY_COUNTRY_MESSAGE : ADDRESS_REQUIRED_MESSAGE;
}

// Stripe metadata holds strings only, so the address travels as ship_* keys
const META_PREFIX = "ship_";

export function addressToMetadata(address: ShippingAddress): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const { key } of FIELDS) {
    const value = address[key];
    if (value) meta[META_PREFIX + key] = value;
  }
  return meta;
}

export function addressFromMetadata(meta: Record<string, string | undefined> | null | undefined): ShippingAddress | null {
  if (!meta) return null;
  const raw: Record<string, string | undefined> = {};
  for (const { key } of FIELDS) raw[key] = meta[META_PREFIX + key];
  return parseShippingAddress(raw);
}

// One line per part, for emails and the admin order page
export function addressLines(address: SavedShippingAddress): string[] {
  return [
    address.name,
    address.address_line1,
    address.address_line2,
    [address.postal_code, address.city].filter(Boolean).join(" "),
    address.state,
    address.country,
  ].filter((line): line is string => Boolean(line));
}
