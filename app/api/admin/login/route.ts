import { NextResponse } from "next/server";
import { z } from "zod";
import { safeEqual } from "@/lib/crypto";
import { clientIp, readJson } from "@/lib/request";
import { rateLimit } from "@/lib/ratelimit";
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/session";

const schema = z.object({ password: z.string().min(1).max(500) });

export async function POST(req: Request) {
  const ip = clientIp(req.headers) ?? "unknown";
  const allowed =
    (await rateLimit(`login:${ip}`, 5, 15 * 60 * 1000)) && (await rateLimit("login:all", 50, 15 * 60 * 1000));
  if (!allowed) {
    return NextResponse.json({ error: "Too many attempts. Wait 15 minutes and try again." }, { status: 429 });
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: "ADMIN_PASSWORD is not set on the server." }, { status: 500 });
  }

  const parsed = schema.safeParse(await readJson(req, 2000));
  if (!parsed.success || !safeEqual(parsed.data.password, expected)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(), sessionCookieOptions);
  return res;
}
