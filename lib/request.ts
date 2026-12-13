import "server-only";

type HeaderSource = { get(name: string): string | null };

export function clientIp(h: HeaderSource): string | null {
  const real = h.get("x-real-ip");
  if (real) return real.trim();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim() || null;
  return null;
}

export function userAgent(h: HeaderSource): string | null {
  return h.get("user-agent")?.slice(0, 512) ?? null;
}

export function siteUrl(h: HeaderSource): string {
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Reads a JSON body with a size cap. Returns null on bad JSON or oversized bodies. */
export async function readJson(req: Request, maxBytes = 32_000): Promise<unknown | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
