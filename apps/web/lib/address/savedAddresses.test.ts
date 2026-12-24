import { test } from "node:test";
import assert from "node:assert/strict";
import { pickSelectedAddress } from "./savedAddresses.ts";

const home = { id: 1, city: "Berlin" };
const office = { id: 2, city: "Munich" };

test("keeps the chosen address while it is still saved", () => {
  assert.equal(pickSelectedAddress([office, home], { id: 1 }), home);
});

test("falls back to the newest saved address", () => {
  assert.equal(pickSelectedAddress([office, home], { id: 99 }), office);
  assert.equal(pickSelectedAddress([office, home], {}), office);
  assert.equal(pickSelectedAddress([office, home], null), office);
});

test("no saved addresses means none selected", () => {
  assert.equal(pickSelectedAddress([], { id: 1 }), null);
});
