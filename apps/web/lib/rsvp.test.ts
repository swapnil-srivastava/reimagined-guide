import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRsvp, RSVP_LIMITS } from "./rsvp.ts";

const eventId = "11111111-2222-4333-8444-555555555555";
const reply = { eventId, familyName: " Example ", kids: [], message: "", isAttending: true, email: "", phone: "", consent: true };

test("keeps a normal reply and trims it", () => {
  assert.deepEqual(parseRsvp({ ...reply, email: " a@example.com ", kids: [{ name: "Kid", age: "5", allergies: "" }] }), {
    row: {
      event_id: eventId,
      family_name: "Example",
      kids: [{ name: "Kid", age: "5", allergies: "" }],
      message: null,
      is_attending: true,
      email: "a@example.com",
      phone: null,
    },
  });
});

test("saves only the known fields", () => {
  const result = parseRsvp({ ...reply, id: "x", created_at: "2000-01-01", kids: [{ name: "Kid", extra: 1 }] });
  assert.ok("row" in result);
  assert.deepEqual(Object.keys(result.row).sort(), ["email", "event_id", "family_name", "is_attending", "kids", "message", "phone"]);
  assert.deepEqual(result.row.kids, [{ name: "Kid", age: "", allergies: "" }]);
});

test("saves nothing without consent, and no allergies without their own", () => {
  const allergy = { ...reply, kids: [{ name: "Kid", age: "5", allergies: "nuts" }] };
  for (const consent of [undefined, false, "true", 1]) assert.ok("error" in parseRsvp({ ...reply, consent }));
  assert.ok("error" in parseRsvp(allergy));
  assert.ok("row" in parseRsvp({ ...allergy, allergyConsent: true }));
});

test("refuses missing, wrong or oversized values", () => {
  const bad: unknown[] = [
    undefined,
    "text",
    { ...reply, eventId: "1" },
    { ...reply, familyName: "  " },
    { ...reply, familyName: { a: 1 } },
    { ...reply, email: "nope" },
    { ...reply, message: "x".repeat(RSVP_LIMITS.message + 1) },
    { ...reply, kids: "two" },
    { ...reply, kids: [null, { name: ["a"] }] },
    { ...reply, kids: Array(RSVP_LIMITS.kids + 1).fill({ name: "Kid" }) },
  ];
  for (const body of bad) assert.ok("error" in parseRsvp(body), JSON.stringify(body)?.slice(0, 80));
});
