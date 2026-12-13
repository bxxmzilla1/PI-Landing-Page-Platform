import type { Lead } from "@prisma/client";
import type { AnswerRecord } from "./quiz";

/** Public JSON shape of a lead, used by the webhook and the pull API. Documented in docs/API.md. */
export function serializeLead(l: Lead) {
  const [firstName, ...rest] = (l.fullName ?? "").trim().split(/\s+/);
  return {
    id: l.id,
    createdAt: l.createdAt.toISOString(),
    status: l.status,
    disqualifyReason: l.disqualifyReason,
    contact: {
      fullName: l.fullName,
      firstName: firstName || null,
      lastName: rest.join(" ") || null,
      phone: l.phone,
    },
    accident: {
      when: l.accidentWhen,
      type: l.accidentType,
      injured: l.injured,
      treatment: l.treatment,
      fault: l.fault,
      lawyerStatus: l.lawyerStatus,
      state: l.state,
    },
    answers: (l.answers ?? []) as AnswerRecord[],
    consent: {
      text: l.consentText,
      version: l.consentVersion,
      at: l.consentAt?.toISOString() ?? null,
      ip: l.ip,
      userAgent: l.userAgent,
      pageUrl: l.pageUrl,
    },
    tracking: {
      utm: (l.utm ?? {}) as Record<string, string>,
      fbclid: l.fbclid,
      fbp: l.fbp,
      fbc: l.fbc,
    },
    delivery: {
      deliveredAt: l.deliveredAt?.toISOString() ?? null,
      attempts: l.deliveryAttempts,
      ackedAt: l.ackedAt?.toISOString() ?? null,
    },
  };
}

export type SerializedLead = ReturnType<typeof serializeLead>;
