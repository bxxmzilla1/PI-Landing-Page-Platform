import "server-only";
import { prisma } from "./prisma";

/**
 * Fixed-window rate limit stored in Postgres, so it holds across serverless instances.
 * Returns true when the request is allowed.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const resetAt = new Date(Date.now() + windowMs).toISOString();
  try {
    // Prisma stores DateTime as UTC in `timestamp without time zone`, so compare in UTC explicitly.
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, (${resetAt}::timestamptz AT TIME ZONE 'utc'))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" < (now() AT TIME ZONE 'utc') THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" < (now() AT TIME ZONE 'utc') THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    if (Math.random() < 0.01) {
      prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {});
    }
    return (rows[0]?.count ?? 1) <= limit;
  } catch (err) {
    console.error("Rate limit check failed", err);
    return true;
  }
}
