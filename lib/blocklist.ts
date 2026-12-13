import "server-only";
import { prisma } from "./prisma";

/** IP matches expire after this long (IPs get reassigned). Cookie and phone matches don't expire. */
export const IP_BLOCK_DAYS = 30;
export const DQ_COOKIE = "dq";
export const VISITOR_COOKIE = "vid";
export const DQ_COOKIE_MAX_AGE = 60 * 60 * 24 * 90;

export async function isBlocked(opts: { ip?: string | null; cookieId?: string | null; phone?: string | null }) {
  const or: object[] = [];
  if (opts.ip) or.push({ ip: opts.ip, createdAt: { gte: new Date(Date.now() - IP_BLOCK_DAYS * 864e5) } });
  if (opts.cookieId) or.push({ cookieId: opts.cookieId });
  if (opts.phone) or.push({ phone: opts.phone });
  if (or.length === 0) return false;
  const hit = await prisma.blockedVisitor.findFirst({ where: { OR: or }, select: { id: true } });
  return !!hit;
}

export const dqCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: DQ_COOKIE_MAX_AGE,
};
