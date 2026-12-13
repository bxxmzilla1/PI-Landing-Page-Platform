import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** Date the files in content/legal were last edited. Update this when you change them. */
export const LEGAL_EFFECTIVE_DATE = "December 12, 2026";

export type LegalDoc = "privacy-policy" | "terms-of-use";

export async function renderLegal(
  doc: LegalDoc,
  vars: { brand: string; siteUrl: string; callbackPhone: string | null },
): Promise<string> {
  const raw = await readFile(path.join(process.cwd(), "content", "legal", `${doc}.md`), "utf8");
  return raw
    .replaceAll("{{BRAND}}", vars.brand)
    .replaceAll("{{SITE_URL}}", vars.siteUrl)
    .replaceAll("{{CALLBACK_PHONE}}", vars.callbackPhone ?? "the number on our website")
    .replaceAll("{{EFFECTIVE_DATE}}", LEGAL_EFFECTIVE_DATE);
}
