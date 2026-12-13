import "server-only";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { randomToken, safeEqual, sha256Hex } from "./crypto";

export const KEY_PREFIX = "pk_live_";

/** Returns the full key (shown once) and what to store. */
export function generateApiKey() {
  const secret = randomToken(40);
  const key = `${KEY_PREFIX}${secret}`;
  return { key, prefix: secret.slice(0, 8), keyHash: sha256Hex(key) };
}

/** Validates `Authorization: Bearer <key>`. Returns the key row, or a 401 response. */
export async function authenticateApiKey(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  const raw = match?.[1];
  if (!raw || !raw.startsWith(KEY_PREFIX) || raw.length > 200) return { error: unauthorized() };

  const prefix = raw.slice(KEY_PREFIX.length, KEY_PREFIX.length + 8);
  const incomingHash = sha256Hex(raw);
  const candidates = await prisma.apiKey.findMany({ where: { prefix } });

  let found: (typeof candidates)[number] | null = null;
  for (const c of candidates) {
    if (safeEqual(c.keyHash, incomingHash)) found = c;
  }
  if (!found || found.revokedAt) return { error: unauthorized() };

  prisma.apiKey.update({ where: { id: found.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return { key: found };
}

function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
}
