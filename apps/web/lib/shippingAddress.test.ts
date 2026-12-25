import { test } from "node:test";
import assert from "node:assert/strict";
import { addressFromMetadata, addressLines, addressProblems, addressToMetadata, ADDRESS_REQUIRED_MESSAGE, DELIVERY_COUNTRY_MESSAGE, deliveryProblems, deliveryRefusal, isValidPostcode, parseDeliveryAddress, parseShippingAddress } from "./shippingAddress.ts";

const valid = {
  address_line1: " Hauptstraße 1 ",
  address_line2: "",
  city: "Berlin",
  postal_code: "10115",
  state: "",
  country: "Germany",
};

test("a complete address is trimmed and empty optional fields dropped", () => {
  assert.deepEqual(parseShippingAddress(valid), {
    address_line1: "Hauptstraße 1",
    city: "Berlin",
    postal_code: "10115",
    country: "Germany",
  });
});

test("missing or blank required fields are refused", () => {
  assert.equal(parseShippingAddress(null), null);
  assert.equal(parseShippingAddress({}), null);
  // The empty address the cart starts with
  assert.equal(parseShippingAddress({ address_line1: "", city: "", postal_code: "", country: "" }), null);
  for (const key of ["address_line1", "city", "postal_code", "country"]) {
    assert.equal(parseShippingAddress({ ...valid, [key]: "  " }), null, key);
  }
});

test("over-long and non-text fields are refused", () => {
  assert.equal(parseShippingAddress({ ...valid, address_line1: "x".repeat(256) }), null);
  assert.equal(parseShippingAddress({ ...valid, postal_code: "1".repeat(21) }), null);
  assert.equal(parseShippingAddress({ ...valid, city: 12345 }), null);
});

test("the address survives the trip through Stripe metadata", () => {
  const address = parseShippingAddress({ ...valid, address_line2: "Apt 4", state: "BE" })!;
  const meta = addressToMetadata(address);
  assert.ok(Object.values(meta).every((value) => typeof value === "string" && value.length <= 500));
  assert.deepEqual(addressFromMetadata(meta), address);
  assert.equal(addressFromMetadata({}), null);
  assert.equal(addressFromMetadata(undefined), null);
});

test("address lines skip empty parts", () => {
  assert.deepEqual(addressLines({ name: "Ana", ...parseShippingAddress(valid)! }), [
    "Ana",
    "Hauptstraße 1",
    "10115 Berlin",
    "Germany",
  ]);
});

test("postcodes from other countries can still be read, junk doesn't", () => {
  for (const code of ["10115", "75008", "SW1A 1AA", "EC1A1BB", "90210", "90210-1234", "110001", "2000", "6011", "D02 X285"]) {
    assert.ok(isValidPostcode(code), code);
  }
  for (const code of ["", "1", "!!", "ab", "ABCDE", "12_45", "-1234", "12345678901"]) {
    assert.ok(!isValidPostcode(code), code);
  }
});

test("problems name each field still needed, in form order", () => {
  assert.deepEqual(addressProblems({ state: "Berlin" }), ["address_line1", "postal_code", "city", "country"]);
  assert.deepEqual(addressProblems({ ...valid, postal_code: "??", city: "123" }), ["postal_code", "city"]);
  assert.deepEqual(addressProblems(valid), []);
  assert.equal(parseShippingAddress({ ...valid, country: "12" }), null);
});

test("new orders ship to Germany only, whichever way it is written", () => {
  for (const country of ["Germany", " deutschland ", "DE", "Allemagne", "जर्मनी"]) {
    assert.ok(parseDeliveryAddress({ ...valid, country }), country);
  }
  for (const country of ["Austria", "India", "Germany Street", "", 5]) {
    assert.equal(parseDeliveryAddress({ ...valid, country }), null, String(country));
    assert.deepEqual(deliveryProblems({ ...valid, country }), ["country"]);
  }
  assert.deepEqual(deliveryProblems({ ...valid, postal_code: "1010" }), ["postal_code"]);
  assert.deepEqual(deliveryProblems({ ...valid, postal_code: "SW1A 1AA", city: "" }), ["city", "postal_code"]);
  assert.equal(parseDeliveryAddress(null), null);
});

test("the refusal says whether the address is incomplete or abroad", () => {
  assert.equal(deliveryRefusal({ ...valid, country: "Austria", postal_code: "1010" }), DELIVERY_COUNTRY_MESSAGE);
  assert.equal(deliveryRefusal({ ...valid, city: "" }), ADDRESS_REQUIRED_MESSAGE);
  assert.equal(deliveryRefusal(undefined), ADDRESS_REQUIRED_MESSAGE);
});

test("a paid order from abroad keeps its address", () => {
  const abroad = { address_line1: "Ringstraße 1", city: "Wien", postal_code: "1010", country: "Austria" };
  assert.deepEqual(addressFromMetadata(addressToMetadata(abroad)), abroad);
});
