import { parsePhoneNumberFromString } from "libphonenumber-js";

/** Returns E.164 for a valid US number, or null. */
export function toE164(input: string): string | null {
  const p = parsePhoneNumberFromString(input, "US");
  if (!p || !p.isValid() || p.country !== "US") return null;
  return p.number;
}

export function formatPhoneDisplay(e164: string): string {
  const p = parsePhoneNumberFromString(e164, "US");
  return p ? p.formatNational() : e164;
}
