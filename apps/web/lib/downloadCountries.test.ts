import { test } from "node:test";
import assert from "node:assert/strict";
import {
  billingCountryRefused,
  DOWNLOAD_COUNTRIES,
  DOWNLOAD_COUNTRY_MESSAGE,
  DOWNLOAD_COUNTRY_REQUIRED_MESSAGE,
  downloadCountryRefusal,
} from "./downloadCountries.ts";

test("downloads are sold in all 27 EU countries and four others", () => {
  assert.equal(new Set(DOWNLOAD_COUNTRIES).size, 31);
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
  assert.equal(billingCountryRefused("GB"), true);
  assert.equal(billingCountryRefused("DE"), false);
  assert.equal(billingCountryRefused(null), false);
  assert.equal(billingCountryRefused(undefined), false);
});
