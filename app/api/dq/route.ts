import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { dqSchema } from "@/lib/schemas";
import { answerColumns, evaluateAnswers } from "@/lib/quiz";
import { clientIp, readJson, userAgent } from "@/lib/request";
import { rateLimit } from "@/lib/ratelimit";
import { DQ_COOKIE, VISITOR_COOKIE, dqCookieOptions } from "@/lib/blocklist";

/** Records a disqualified visitor: saves their partial answers, blocks IP + cookie, sets dq=1. */
export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  if (!(await rateLimit(`dq:${ip ?? "unknown"}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = dqSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { answers, pageUrl, utm, fbclid } = parsed.data;

  const result = evaluateAnswers(answers);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  if (!result.disqualifiedBy) return NextResponse.json({ error: "Answers do not disqualify" }, { status: 400 });

  const jar = await cookies();
  const cookieId = jar.get(VISITOR_COOKIE)?.value ?? null;

  const lead = await prisma.lead.create({
    data: {
      status: "disqualified",
      disqualifyReason: result.disqualifiedBy.answer,
      answers: result.records,
      ...answerColumns(answers),
      ip,
      userAgent: userAgent(req.headers),
      pageUrl: pageUrl ?? null,
      utm: utm ?? {},
      fbclid: fbclid ?? null,
      fbp: jar.get("_fbp")?.value ?? null,
      fbc: jar.get("_fbc")?.value ?? null,
    },
  });

  await prisma.blockedVisitor.create({
    data: { ip, cookieId, reason: result.disqualifiedBy.answer, leadId: lead.id },
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(DQ_COOKIE, "1", dqCookieOptions);
  return res;
}
