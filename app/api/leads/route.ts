import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { waitUntil } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { leadSchema } from "@/lib/schemas";
import { answerColumns, evaluateAnswers } from "@/lib/quiz";
import { isStateName } from "@/lib/states";
import { toE164 } from "@/lib/phone";
import { clientIp, readJson, siteUrl, userAgent } from "@/lib/request";
import { rateLimit } from "@/lib/ratelimit";
import { VISITOR_COOKIE, isBlocked } from "@/lib/blocklist";
import { CONSENT_VERSION, consentText } from "@/lib/consent";
import { getPublicSettings } from "@/lib/settings";
import { deliverLead } from "@/lib/webhook";
import { resolveFbc, sendCapiEvent } from "@/lib/meta";
import { resolveOppref, sendOpenAILead } from "@/lib/openai-capi";

export const maxDuration = 60;

const DUPLICATE_DAYS = 30;

function fail(status: number, error: string, code?: string) {
  return NextResponse.json({ ok: false, error, code }, { status });
}

export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  if (!(await rateLimit(`lead:${ip ?? "unknown"}`, 5, 60 * 60 * 1000))) {
    return fail(429, "Too many submissions. Please try again later.");
  }

  const parsed = leadSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Please check your details and try again.");
  const body = parsed.data;

  const jar = await cookies();
  const cookieId = jar.get(VISITOR_COOKIE)?.value ?? null;

  // Never trust the client: re-run the screening rules.
  const evaluated = evaluateAnswers(body.answers);
  if (!evaluated.ok || !evaluated.complete) return fail(400, "Please answer every question.");
  if (!isStateName(body.state)) return fail(400, "Please choose your state.");
  if (body.consentVersion !== CONSENT_VERSION) return fail(400, "Please reload the page and try again.");

  const phone = toE164(body.phone);
  if (!phone) return fail(400, "Please enter a valid US mobile number.");

  if (evaluated.disqualifiedBy) {
    const lead = await prisma.lead.create({
      data: {
        status: "disqualified",
        disqualifyReason: evaluated.disqualifiedBy.answer,
        answers: evaluated.records,
        ...answerColumns(body.answers),
        state: body.state,
        ip,
        userAgent: userAgent(req.headers),
        pageUrl: body.pageUrl ?? null,
      },
    });
    await prisma.blockedVisitor.create({
      data: { ip, cookieId, phone, reason: evaluated.disqualifiedBy.answer, leadId: lead.id },
    });
    return fail(403, "Not eligible", "disqualified");
  }

  if (await isBlocked({ ip, cookieId, phone })) return fail(403, "Not eligible", "blocked");

  const recent = await prisma.lead.findFirst({
    where: { phone, status: "qualified", createdAt: { gte: new Date(Date.now() - DUPLICATE_DAYS * 864e5) } },
    select: { id: true },
  });
  if (recent) return fail(409, "We already have your request. A specialist will call you shortly.", "duplicate");

  const settings = await getPublicSettings();
  const fbp = jar.get("_fbp")?.value ?? null;
  const fbc = resolveFbc(jar.get("_fbc")?.value, body.fbclid);
  const ua = userAgent(req.headers);

  const lead = await prisma.lead.create({
    data: {
      status: "qualified",
      answers: evaluated.records,
      ...answerColumns(body.answers),
      state: body.state,
      fullName: body.fullName,
      phone,
      // Stored text is rebuilt server-side from the same template the form renders.
      consentText: consentText(settings.brandName),
      consentVersion: CONSENT_VERSION,
      consentAt: new Date(),
      ip,
      userAgent: ua,
      pageUrl: body.pageUrl ?? null,
      utm: body.utm ?? {},
      fbclid: body.fbclid ?? null,
      fbp,
      fbc,
      // TrustedForm / Jornaya: add trustedFormCertUrl / jornayaLeadId columns to the Lead model and store them here.
    },
  });

  waitUntil(deliverLead(lead.id).catch((err) => console.error("Webhook delivery failed", err)));
  if (body.eventId) {
    waitUntil(
      sendCapiEvent({
        name: "Lead",
        eventId: body.eventId,
        sourceUrl: body.pageUrl,
        user: { phone, fullName: body.fullName, state: body.state, fbp, fbc, ip, userAgent: ua },
      }),
    );
    const oaiConsent = jar.get("__oaiq_consent")?.value !== "false";
    waitUntil(
      sendOpenAILead({
        eventId: body.eventId,
        sourceUrl: body.pageUrl || `${siteUrl(req.headers)}/`,
        phone,
        fullName: body.fullName,
        state: body.state,
        ip,
        userAgent: ua,
        oppref: oaiConsent ? resolveOppref(jar.get("__oppref")?.value, body.pageUrl) : null,
        obref: oaiConsent ? (jar.get("__obref")?.value ?? null) : null,
      }),
    );
  }

  return NextResponse.json({ ok: true, leadId: lead.id });
}
