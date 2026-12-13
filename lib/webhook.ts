import "server-only";
import type { Lead } from "@prisma/client";
import { prisma } from "./prisma";
import { decrypt, hmacSha256Hex } from "./crypto";
import { getSettingsFresh } from "./settings";
import { serializeLead, type SerializedLead } from "./serialize";

const BACKOFF_MS = [1000, 3000, 9000];
const ATTEMPT_TIMEOUT_MS = 8000;

export type WebhookResult = { ok: true; status: number } | { ok: false; error: string; status?: number };

/** Signs and POSTs a payload once. */
export async function postSigned(url: string, secret: string, leadId: string, payload: object): Promise<WebhookResult> {
  const body = JSON.stringify(payload);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "lead-webhook/1.0",
        "X-Event": "lead.created",
        "X-Lead-Id": leadId,
        "X-Signature": `sha256=${hmacSha256Hex(secret, body)}`,
      },
      body,
      signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.ok) return { ok: true, status: res.status };
    const text = (await res.text().catch(() => "")).slice(0, 300);
    return { ok: false, status: res.status, error: `HTTP ${res.status}${text ? `: ${text}` : ""}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export function webhookPayload(lead: SerializedLead, test = false) {
  return { event: "lead.created", test, sentAt: new Date().toISOString(), lead };
}

/**
 * Delivers a qualified lead to Settings.webhookUrl, retrying with backoff.
 * Records attempts and the last error on the lead.
 */
export async function deliverLead(leadId: string, opts: { retries?: number } = {}): Promise<WebhookResult> {
  const retries = opts.retries ?? BACKOFF_MS.length;
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return { ok: false, error: "Lead not found" };
  if (lead.status !== "qualified") return { ok: false, error: "Only qualified leads are delivered" };

  const settings = await getSettingsFresh();
  const url = settings?.webhookUrl;
  const secret = decrypt(settings?.webhookSecret);
  if (!url || !secret) {
    const error = !url ? "No webhook URL set" : "No webhook secret set";
    await prisma.lead.update({ where: { id: leadId }, data: { lastDeliveryError: error } });
    return { ok: false, error };
  }

  let result: WebhookResult = { ok: false, error: "Not attempted" };
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(BACKOFF_MS[Math.min(attempt - 1, BACKOFF_MS.length - 1)]);
    result = await postSigned(url, secret, lead.id, webhookPayload(serializeLead(lead)));
    await recordAttempt(lead, result);
    if (result.ok) break;
    // 4xx other than 408/429 won't succeed on retry
    if (result.status && result.status >= 400 && result.status < 500 && result.status !== 408 && result.status !== 429) break;
  }
  return result;
}

async function recordAttempt(lead: Lead, result: WebhookResult) {
  await prisma.lead.update({
    where: { id: lead.id },
    data: {
      deliveryAttempts: { increment: 1 },
      ...(result.ok ? { deliveredAt: new Date(), lastDeliveryError: null } : { lastDeliveryError: result.error }),
    },
  });
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
