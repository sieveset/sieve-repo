/** True for null, empty or whitespace-only text: the one rule for "required text is missing". */
export function isBlank(value: string | null): boolean {
  return value === null || value.trim().length === 0;
}
