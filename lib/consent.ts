/** Bump when the wording below changes, so stored leads show which text they agreed to. */
export const CONSENT_VERSION = "v1-2026-12-12";

export function consentText(brand: string): string {
  return (
    `By checking this box, I agree that ${brand} and its participating law firm may call and text me ` +
    `at the number above, including with automated technology, AI voice assistants, and prerecorded or ` +
    `artificial voice messages. Calls may be recorded. Consent is not required to use this service. ` +
    `Msg & data rates may apply. Reply STOP to opt out. See our Privacy Policy and Terms.`
  );
}
