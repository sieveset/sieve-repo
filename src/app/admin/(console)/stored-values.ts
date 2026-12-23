// Users write their own profiles and draft Jobs, so a list that reads them all can't trust any value's
// type: one bad record must not break the list.

export function storedText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value !== '' ? value : fallback;
}

/** The date in a Firestore timestamp, or null if the value is missing or isn't one. */
export function storedDate(value: unknown): Date | null {
  if (typeof value !== 'object' || value === null) return null;
  // Firestore can't store functions, so only a real timestamp has this one.
  return 'toDate' in value && typeof value.toDate === 'function' ? value.toDate() : null;
}
