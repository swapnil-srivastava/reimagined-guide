import { test } from "node:test";
import assert from "node:assert/strict";
import {
  billingPlaceRefused,
  DOWNLOAD_COUNTRIES,
  DOWNLOAD_COUNTRY_MESSAGE,
  DOWNLOAD_COUNTRY_REQUIRED_MESSAGE,
  DOWNLOAD_PROVINCE_REQUIRED_MESSAGE,
  downloadCountryRefusal,
} from "./downloadCountries.ts";

test("downloads are sold in all 27 EU countries and five others", () => {
  assert.equal(new Set(DOWNLOAD_COUNTRIES).size, 32);
  for (const code of ["DE", "FR", "GR", "CH", "US", "AU", "NZ"]) assert.equal(downloadCountryRefusal(code), null);
});

test("countries that want a tax registration from the first sale are refused", () => {
  for (const code of ["GB", "IN"]) assert.equal(downloadCountryRefusal(code), DOWNLOAD_COUNTRY_MESSAGE);
});

test("a missing or odd country is refused", () => {
  for (const value of [undefined, null, "", 5, ["DE"]]) assert.equal(downloadCountryRefusal(value), DOWNLOAD_COUNTRY_REQUIRED_MESSAGE);
  assert.equal(downloadCountryRefusal("de"), DOWNLOAD_COUNTRY_MESSAGE);
});

test("a billing country only stops the sale when the provider sends one we don't sell to", () => {
  assert.equal(billingPlaceRefused({ country: "GB" }), true);
  // A German postcode or a US state can look like Saskatchewan's
  assert.equal(billingPlaceRefused({ country: "DE", state: "SK", postal_code: "S1" }), false);
  assert.equal(billingPlaceRefused({ country: null }), false);
  assert.equal(billingPlaceRefused(null), false);
  assert.equal(billingPlaceRefused(undefined), false);
});

test("Canada is sold to by province, without Saskatchewan", () => {
  assert.equal(downloadCountryRefusal("CA"), DOWNLOAD_PROVINCE_REQUIRED_MESSAGE);
  for (const code of ["CA-ON", "CA-QC", "CA-BC"]) assert.equal(downloadCountryRefusal(code), null);
  for (const code of ["CA-SK", "CA-", "CA-XX"]) assert.equal(downloadCountryRefusal(code), DOWNLOAD_COUNTRY_MESSAGE);
  assert.equal(billingPlaceRefused({ country: "CA", state: "ON", postal_code: "K1A 0B1" }), false);
  assert.equal(billingPlaceRefused({ country: "CA" }), false);
  assert.equal(billingPlaceRefused({ country: "CA", state: "SK", postal_code: "S4P 2Z6" }), true);
  assert.equal(billingPlaceRefused({ country: "CA", state: "Saskatchewan" }), true);
  assert.equal(billingPlaceRefused({ country: "CA", postal_code: "s4p2z6" }), true);
});
