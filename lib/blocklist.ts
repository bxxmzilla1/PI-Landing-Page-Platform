import "server-only";
import { prisma } from "./prisma";

/** IP matches expire after this long (IPs get reassigned). Cookie and phone matches don't expire. */
export const IP_BLOCK_DAYS = 30;
export const VISITOR_COOKIE = "vid";

/** The Blocked table is the only source of truth, so removing a row in the admin lets the visitor back in. */
export async function isBlocked(opts: { ip?: string | null; cookieId?: string | null; phone?: string | null }) {
  const or: object[] = [];
  if (opts.ip) or.push({ ip: opts.ip, createdAt: { gte: new Date(Date.now() - IP_BLOCK_DAYS * 864e5) } });
  if (opts.cookieId) or.push({ cookieId: opts.cookieId });
  if (opts.phone) or.push({ phone: opts.phone });
  if (or.length === 0) return false;
  const hit = await prisma.blockedVisitor.findFirst({ where: { OR: or }, select: { id: true } });
  return !!hit;
}
