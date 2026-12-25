// Checks and tidies an invite reply before it is saved. Pure, so it can be
// tested without a database.

export interface RsvpRow {
  event_id: string;
  family_name: string;
  kids: { name: string; age: string; allergies: string }[];
  message: string | null;
  is_attending: boolean;
  email: string | null;
  phone: string | null;
}

export const RSVP_LIMITS = { name: 120, message: 2000, email: 254, phone: 40, age: 10, allergies: 300, kids: 15 };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trimmed text, "" when missing, null when it is not text or too long. */
function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" && typeof value !== "number") return null;
  const trimmed = String(value).trim();
  return trimmed.length <= max ? trimmed : null;
}

/** The row to save, or a message saying what is wrong with the reply. */
export function parseRsvp(body: unknown): { row: RsvpRow } | { error: string } {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  if (typeof input.eventId !== "string" || !UUID.test(input.eventId)) return { error: "Unknown event" };

  const familyName = text(input.familyName, RSVP_LIMITS.name);
  if (!familyName) return { error: "Family name is missing or too long" };

  const message = text(input.message, RSVP_LIMITS.message);
  if (message === null) return { error: "Message is too long" };

  const email = text(input.email, RSVP_LIMITS.email);
  if (email === null || (email && !EMAIL.test(email))) return { error: "Email is not valid" };

  const phone = text(input.phone, RSVP_LIMITS.phone);
  if (phone === null) return { error: "Phone number is not valid" };

  const kidsInput = input.kids ?? [];
  if (!Array.isArray(kidsInput) || kidsInput.length > RSVP_LIMITS.kids) return { error: "Too many children" };
  const kids: RsvpRow["kids"] = [];
  for (const kid of kidsInput) {
    const name = text(kid?.name, RSVP_LIMITS.name);
    const age = text(kid?.age, RSVP_LIMITS.age);
    const allergies = text(kid?.allergies, RSVP_LIMITS.allergies);
    if (name === null || age === null || allergies === null) return { error: "Child details are not valid" };
    kids.push({ name, age, allergies });
  }

  // Consent is the only legal basis for these details, and allergies (health
  // data) need their own. Nothing is saved without it.
  if (input.consent !== true) return { error: "Consent is missing" };
  if (kids.some((kid) => kid.allergies) && input.allergyConsent !== true) return { error: "Consent for allergies is missing" };

  return {
    row: {
      event_id: input.eventId,
      family_name: familyName,
      kids,
      message: message || null,
      is_attending: input.isAttending === true,
      email: email || null,
      phone: phone || null,
    },
  };
}
