import "server-only";
import { decrypt, sha256Hex } from "./crypto";
import { getSettingsRow } from "./settings";

const ENDPOINT = "https://bzr.openai.com/v1/events";

/**
 * Only identity and technical fields go to OpenAI. Never add quiz answers
 * (injury, treatment, fault, accident details) here.
 */
export type OpenAILeadEvent = {
  eventId: string;
  sourceUrl: string;
  phone?: string | null;
  fullName?: string | null;
  state?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  oppref?: string | null;
  obref?: string | null;
};

// Lowercase, strip whitespace and ASCII punctuation; keep non-ASCII letters as-is.
const normName = (s: string) => s.toLowerCase().replace(/[\s!-/:-@[-`{-~]/g, "");
const hashList = (v: string | null | undefined) => (v ? [sha256Hex(v)] : undefined);

function user(ev: OpenAILeadEvent) {
  const [first, ...rest] = (ev.fullName ?? "").trim().split(/\s+/);
  const digits = ev.phone ? ev.phone.replace(/\D/g, "").replace(/^0+/, "") : "";
  return {
    obref: ev.obref || undefined,
    phone_numbers_sha256: hashList(digits.length >= 8 && digits.length <= 15 ? digits : null),
    first_names_sha256: hashList(first ? normName(first) : null),
    last_names_sha256: hashList(rest.length ? normName(rest.join("")) : null),
    regions: ev.state ? [ev.state] : undefined,
    countries: ["US"],
    ip_address: ev.ip || undefined,
    user_agent: ev.userAgent || undefined,
  };
}

/** Prefers the pixel's __oppref cookie, falls back to ?oppref= on the page URL. */
export function resolveOppref(cookie: string | null | undefined, pageUrl: string | null | undefined): string | null {
  if (cookie) return cookie;
  try {
    return pageUrl ? new URL(pageUrl).searchParams.get("oppref") : null;
  } catch {
    return null;
  }
}

export type OpenAIResult = { ok: true } | { ok: false; error: string; skipped?: boolean };

type OpenAISettings = { openaiPixelId: string | null; openaiCapiKey: string | null };

export async function sendOpenAILead(
  ev: OpenAILeadEvent,
  opts: { validateOnly?: boolean; settings?: OpenAISettings | null } = {},
): Promise<OpenAIResult> {
  const s = opts.settings ?? (await getSettingsRow());
  const pixelId = s?.openaiPixelId;
  const key = decrypt(s?.openaiCapiKey);
  if (!pixelId || !key) return { ok: false, skipped: true, error: "Pixel ID or Conversions API key not set" };

  const body = {
    validate_only: !!opts.validateOnly,
    events: [
      {
        id: ev.eventId,
        type: "lead_created",
        timestamp_ms: Date.now(),
        ...(ev.oppref ? { oppref: ev.oppref } : {}),
        source_url: ev.sourceUrl,
        action_source: "web",
        user: user(ev),
        data: { type: "customer_action" },
      },
    ],
  };

  try {
    const res = await fetch(`${ENDPOINT}?pid=${encodeURIComponent(pixelId)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) {
      const text = (await res.text().catch(() => "")).slice(0, 300);
      console.error("OpenAI CAPI error", res.status, text);
      return { ok: false, error: `HTTP ${res.status}${text ? `: ${text}` : ""}` };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("OpenAI CAPI request failed", msg);
    return { ok: false, error: msg };
  }
}
