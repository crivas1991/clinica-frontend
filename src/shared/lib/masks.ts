/**
 * Input masks for document numbers: reception types only digits and letters and the separators
 * are added while typing. The API applies the same rule, so a number pasted without hyphens is
 * stored the same way.
 */

const SLOT = /[A-Za-z0-9]/;

/**
 * Formats a value with the shape of an example: "012345678" with "01234567-8" → "01234567-8".
 * Without example only uppercases and removes spaces. Extra characters are kept so the
 * validation message can point them out.
 */
export function maskWithExample(value: string, example: string | null | undefined): string {
  const typed = value.toUpperCase().replace(/\s+/g, "");
  if (!example) return typed;

  const characters = typed.replace(/[^A-Z0-9]/g, "");
  let result = "";
  let next = 0;
  for (const char of example) {
    if (next >= characters.length) break;
    // A separator is written only when a character follows it (no hanging hyphen while typing).
    result += SLOT.test(char) ? characters[next++] : char;
  }
  return result + characters.slice(next);
}

export const DUI_EXAMPLE = "01234567-8";
export const NIT_EXAMPLE = "0614-010190-101-1";

/** Guardian document: digits only → DUI shape; with letters (a passport) → as typed. */
export function maskGuardianDocument(value: string): string {
  const typed = value.toUpperCase().replace(/\s+/g, "");
  return /^[\d-]*$/.test(typed) ? maskWithExample(typed, DUI_EXAMPLE) : typed;
}

/** NIT on leaving the field: 14 digits → 0614-010190-101-1; 9 digits (a DUI) → 01234567-8. */
export function formatNit(value: string): string {
  const digits = value.replace(/[\s-]/g, "");
  if (/^\d{14}$/.test(digits)) return maskWithExample(digits, NIT_EXAMPLE);
  if (/^\d{9}$/.test(digits)) return maskWithExample(digits, DUI_EXAMPLE);
  return value.trim();
}
