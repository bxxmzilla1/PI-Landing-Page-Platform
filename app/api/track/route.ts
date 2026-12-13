import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { waitUntil } from "@vercel/functions";
import { trackSchema } from "@/lib/schemas";
import { clientIp, readJson, userAgent } from "@/lib/request";
import { rateLimit } from "@/lib/ratelimit";
import { getSettingsRow } from "@/lib/settings";
import { sendCapiEvent } from "@/lib/meta";

/** Mirrors the browser PageView to the Conversions API with the same event_id. */
export async function POST(req: Request) {
  const s = await getSettingsRow();
  if (!s?.metaPixelId || !s.metaCapiToken) return new NextResponse(null, { status: 204 });

  const parsed = trackSchema.safeParse(await readJson(req, 4000));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const ip = clientIp(req.headers);
  if (!(await rateLimit(`track:${ip ?? "unknown"}`, 30, 10 * 60 * 1000))) {
    return new NextResponse(null, { status: 204 });
  }

  const jar = await cookies();
  waitUntil(
    sendCapiEvent({
      name: "PageView",
      eventId: parsed.data.eventId,
      sourceUrl: parsed.data.url,
      user: { fbp: jar.get("_fbp")?.value, fbc: jar.get("_fbc")?.value, ip, userAgent: userAgent(req.headers) },
    }),
  );
  return new NextResponse(null, { status: 204 });
}
