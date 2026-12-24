// Signed-in customers can keep several delivery addresses (shop audit S11).
// The addresses table already allows many rows per user; RLS limits each
// customer to their own rows.

/** Enough for home, work, family and a few gifts; keeps the cart list short */
export const MAX_SAVED_ADDRESSES = 10;

/** Newest change first, so a just-added or just-edited address is on top */
export const ADDRESS_ORDER = { column: "updated_at", nullsFirst: false, ascending: false } as const;

interface WithId {
  id: number;
}

/**
 * The address the cart ships to: the one already chosen if it is still saved,
 * otherwise the newest one, or null when there are none.
 */
export function pickSelectedAddress<T extends WithId>(saved: T[], current: { id?: unknown } | null | undefined): T | null {
  const currentId = current && typeof current.id === "number" ? current.id : null;
  return saved.find((address) => address.id === currentId) ?? saved[0] ?? null;
}
