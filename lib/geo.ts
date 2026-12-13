import "server-only";
import { env } from "./env";
import { stateCodeFromName, stateNameFromCode } from "./states";

type HeaderSource = { get(name: string): string | null };

/** Detects the visitor's US state: Vercel geo headers first, then ipinfo.io. */
export async function detectState(h: HeaderSource, ip: string | null): Promise<string | null> {
  const country = h.get("x-vercel-ip-country");
  const region = h.get("x-vercel-ip-country-region");
  if (region && (!country || country === "US")) {
    const name = stateNameFromCode(region);
    if (name) return name;
  }

  const token = env.ipinfoToken;
  if (!token || !ip || isPrivateIp(ip)) return null;

  try {
    const res = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}?token=${encodeURIComponent(token)}`, {
      signal: AbortSignal.timeout(1500),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { country?: string; region?: string };
    if (data.country !== "US" || !data.region) return null;
    const code = stateCodeFromName(data.region);
    return code ? stateNameFromCode(code) : null;
  } catch {
    return null;
  }
}

function isPrivateIp(ip: string): boolean {
  return (
    ip === "::1" ||
    ip.startsWith("127.") ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("::ffff:127.")
  );
}
