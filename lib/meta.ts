import "server-only";
import { decrypt, sha256Hex } from "./crypto";
import { getSettingsRow } from "./settings";
import { stateCodeFromName } from "./states";

const GRAPH_VERSION = "v23.0";

/**
 * Only identity and technical fields go to Meta. Never add quiz answers
 * (injury, treatment, fault, accident details) here: Meta restricts health data.
 */
export type CapiUser = {
  phone?: string | null;
  fullName?: string | null;
  state?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  ip?: string | null;
  userAgent?: string | null;
};

export type CapiEvent = {
  name: "PageView" | "Lead";
  eventId: string;
  sourceUrl?: string | null;
  user: CapiUser;
};

const norm = (s: string) => s.trim().toLowerCase();
const hash = (s: string | null | undefined) => (s ? [sha256Hex(s)] : undefined);

function userData(u: CapiUser) {
  const [first, ...rest] = (u.fullName ?? "").trim().split(/\s+/);
  const last = rest.join(" ");
  const st = stateCodeFromName(u.state);
  return {
    ph: hash(u.phone ? u.phone.replace(/\D/g, "") : null),
    fn: hash(first ? norm(first) : null),
    ln: hash(last ? norm(last) : null),
    st: hash(st ? st.toLowerCase() : null),
    country: hash("us"),
    fbp: u.fbp || undefined,
    fbc: u.fbc || undefined,
    client_ip_address: u.ip || undefined,
    client_user_agent: u.userAgent || undefined,
  };
}

export type CapiResult = { ok: true; response: unknown } | { ok: false; error: string; skipped?: boolean };

type MetaSettings = { metaPixelId: string | null; metaCapiToken: string | null; metaTestEventCode: string | null };

export async function sendCapiEvent(
  ev: CapiEvent,
  opts: { testEventCode?: string | null; settings?: MetaSettings | null } = {},
): Promise<CapiResult> {
  const s = opts.settings ?? (await getSettingsRow());
  const pixelId = s?.metaPixelId;
  const token = decrypt(s?.metaCapiToken);
  if (!pixelId || !token) return { ok: false, skipped: true, error: "Pixel ID or Conversions API token not set" };

  const testCode = opts.testEventCode ?? s?.metaTestEventCode ?? undefined;
  const body = {
    data: [
      {
        event_name: ev.name,
        event_time: Math.floor(Date.now() / 1000),
        event_id: ev.eventId,
        action_source: "website",
        event_source_url: ev.sourceUrl || undefined,
        user_data: userData(ev.user),
      },
    ],
    ...(testCode ? { test_event_code: testCode } : {}),
    access_token: token,
  };

  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pixelId)}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = (json as { error?: { message?: string } } | null)?.error?.message ?? `HTTP ${res.status}`;
      console.error("Meta CAPI error", msg);
      return { ok: false, error: msg };
    }
    return { ok: true, response: json };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Meta CAPI request failed", msg);
    return { ok: false, error: msg };
  }
}

/** Builds fbc from fbclid when the _fbc cookie isn't set yet. */
export function resolveFbc(fbcCookie: string | null | undefined, fbclid: string | null | undefined): string | null {
  if (fbcCookie) return fbcCookie;
  if (fbclid) return `fb.1.${Date.now()}.${fbclid}`;
  return null;
}
