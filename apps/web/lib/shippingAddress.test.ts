import { test } from "node:test";
import assert from "node:assert/strict";
import { addressFromMetadata, addressLines, addressToMetadata, parseShippingAddress } from "./shippingAddress.ts";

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
