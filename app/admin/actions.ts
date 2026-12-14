"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { decrypt, encrypt, newWebhookSecret } from "@/lib/crypto";
import { generateApiKey } from "@/lib/apiauth";
import { getSettingsFresh, invalidateSettings } from "@/lib/settings";
import { THEME_IDS } from "@/lib/themes";
import { toE164 } from "@/lib/phone";
import { deliverLead, postSigned, webhookPayload } from "@/lib/webhook";
import { sendCapiEvent } from "@/lib/meta";
import { sendOpenAILead } from "@/lib/openai-capi";
import { clientIp, userAgent, siteUrl } from "@/lib/request";
import { CONSENT_VERSION, consentText } from "@/lib/consent";
import { QUESTIONS } from "@/lib/quiz";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

async function ensureSettings() {
  return prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1, webhookSecret: encrypt(newWebhookSecret()) },
    update: {},
  });
}

/* ---------------- API keys ---------------- */

export async function createApiKey(name: string): Promise<{ ok: true; key: string } | { ok: false; error: string }> {
  await requireAdmin();
  const clean = name.trim().slice(0, 80) || "Untitled key";
  const { key, prefix, keyHash } = generateApiKey();
  await prisma.apiKey.create({ data: { name: clean, prefix, keyHash } });
  revalidatePath("/admin/keys");
  return { ok: true, key };
}

export async function revokeApiKey(id: string): Promise<ActionResult> {
  await requireAdmin();
  await prisma.apiKey.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });
  revalidatePath("/admin/keys");
  return { ok: true };
}

/* ---------------- Webhook ---------------- */

const webhookUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must start with https://")
  .refine((v) => {
    if (!v) return true;
    try {
      new URL(v);
      return true;
    } catch {
      return false;
    }
  }, "Not a valid URL");

export async function saveWebhookUrl(url: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = webhookUrlSchema.safeParse(url);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid URL" };
  await ensureSettings();
  await prisma.settings.update({ where: { id: 1 }, data: { webhookUrl: parsed.data || null } });
  invalidateSettings();
  return { ok: true, message: "Saved" };
}

export async function revealWebhookSecret(): Promise<{ ok: true; secret: string } | { ok: false; error: string }> {
  await requireAdmin();
  const s = await ensureSettings();
  const secret = decrypt(s.webhookSecret);
  if (!secret) return { ok: false, error: "No secret yet. Click Regenerate." };
  return { ok: true, secret };
}

export async function regenerateWebhookSecret(): Promise<{ ok: true; secret: string }> {
  await requireAdmin();
  await ensureSettings();
  const secret = newWebhookSecret();
  await prisma.settings.update({ where: { id: 1 }, data: { webhookSecret: encrypt(secret) } });
  invalidateSettings();
  return { ok: true, secret };
}

export async function sendTestLead(): Promise<ActionResult> {
  await requireAdmin();
  const s = await getSettingsFresh();
  const secret = decrypt(s?.webhookSecret);
  if (!s?.webhookUrl) return { ok: false, error: "Save a webhook URL first." };
  if (!secret) return { ok: false, error: "No signing secret. Click Regenerate." };

  const h = await headers();
  const now = new Date().toISOString();
  const id = `test_${Date.now()}`;
  const answers = QUESTIONS.map((q) => ({ questionKey: q.key, question: q.title, answer: q.options[0]!.label }));
  const lead = {
    id,
    createdAt: now,
    status: "qualified" as const,
    disqualifyReason: null,
    contact: { fullName: "Test Lead", firstName: "Test", lastName: "Lead", phone: "+15555550123" },
    accident: {
      when: answers[0]!.answer,
      type: answers[1]!.answer,
      injured: answers[2]!.answer,
      treatment: answers[3]!.answer,
      fault: answers[4]!.answer,
      lawyerStatus: answers[5]!.answer,
      state: "Texas",
    },
    answers,
    consent: {
      text: consentText(s.brandName),
      version: CONSENT_VERSION,
      at: now,
      ip: clientIp(h),
      userAgent: userAgent(h),
      pageUrl: siteUrl(h) + "/",
    },
    tracking: { utm: { utm_source: "test" }, fbclid: null, fbp: null, fbc: null },
    delivery: { deliveredAt: null, attempts: 0, ackedAt: null },
  };

  const result = await postSigned(s.webhookUrl, secret, id, webhookPayload(lead, true));
  return result.ok ? { ok: true, message: `Test lead delivered (${result.status} OK)` } : { ok: false, error: result.error };
}

/* ---------------- Meta ---------------- */

const metaSchema = z.object({
  pixelId: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{5,20}$/.test(v), "Pixel ID should be digits only"),
  testEventCode: z.string().trim().max(40),
  capiToken: z.string().trim().max(1000),
  clearToken: z.boolean().optional(),
});

export async function saveMeta(input: z.infer<typeof metaSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = metaSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { pixelId, testEventCode, capiToken, clearToken } = parsed.data;
  await ensureSettings();
  await prisma.settings.update({
    where: { id: 1 },
    data: {
      metaPixelId: pixelId || null,
      metaTestEventCode: testEventCode || null,
      ...(capiToken ? { metaCapiToken: encrypt(capiToken) } : clearToken ? { metaCapiToken: null } : {}),
    },
  });
  invalidateSettings();
  return { ok: true, message: "Saved" };
}

export async function sendTestEvent(): Promise<ActionResult> {
  await requireAdmin();
  const s = await getSettingsFresh();
  if (!s?.metaPixelId || !s.metaCapiToken) return { ok: false, error: "Save a Pixel ID and access token first." };
  if (!s.metaTestEventCode) {
    return { ok: false, error: "Add a test event code (Events Manager → Test events) so the test isn't counted as a real lead." };
  }
  const h = await headers();
  const result = await sendCapiEvent(
    {
      name: "Lead",
      eventId: `test_${Date.now()}`,
      sourceUrl: siteUrl(h) + "/",
      user: { phone: "+15555550123", fullName: "Test Lead", state: "Texas", ip: clientIp(h), userAgent: userAgent(h) },
    },
    { testEventCode: s.metaTestEventCode, settings: s },
  );
  return result.ok ? { ok: true, message: "Test event sent. Check Events Manager → Test events." } : { ok: false, error: result.error };
}

/* ---------------- OpenAI (ChatGPT Ads) pixel ---------------- */

const openaiPixelSchema = z.object({
  pixelId: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[A-Za-z0-9_-]{8,64}$/.test(v), "Pixel ID should be letters and numbers only"),
  debug: z.boolean(),
  capiKey: z.string().trim().max(1000),
  clearKey: z.boolean().optional(),
});

export async function saveOpenAIPixel(input: z.infer<typeof openaiPixelSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = openaiPixelSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { pixelId, debug, capiKey, clearKey } = parsed.data;
  await ensureSettings();
  await prisma.settings.update({
    where: { id: 1 },
    data: {
      openaiPixelId: pixelId || null,
      openaiPixelDebug: debug,
      ...(capiKey ? { openaiCapiKey: encrypt(capiKey) } : clearKey ? { openaiCapiKey: null } : {}),
    },
  });
  invalidateSettings();
  return { ok: true, message: "Saved" };
}

/** Sends a lead_created with validate_only, so OpenAI checks the key and payload without recording a conversion. */
export async function sendOpenAITestEvent(): Promise<ActionResult> {
  await requireAdmin();
  const s = await getSettingsFresh();
  if (!s?.openaiPixelId || !s.openaiCapiKey) return { ok: false, error: "Save a Pixel ID and Conversions API key first." };
  const h = await headers();
  const result = await sendOpenAILead(
    {
      eventId: `test_${Date.now()}`,
      sourceUrl: siteUrl(h) + "/",
      phone: "+15555550123",
      fullName: "Test Lead",
      state: "Texas",
      ip: clientIp(h),
      userAgent: userAgent(h),
    },
    { validateOnly: true, settings: s },
  );
  return result.ok ? { ok: true, message: "Key and event accepted (validate only, nothing recorded)." } : { ok: false, error: result.error };
}

/* ---------------- Branding ---------------- */

const brandingSchema = z.object({
  brandName: z.string().trim().min(1, "Brand name is required").max(80),
  themeId: z.enum(THEME_IDS),
  callbackPhone: z.string().trim().max(40),
});

export async function saveBranding(input: z.infer<typeof brandingSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = brandingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { brandName, themeId, callbackPhone } = parsed.data;
  let phone: string | null = null;
  if (callbackPhone) {
    phone = toE164(callbackPhone);
    if (!phone) return { ok: false, error: "Call-back number must be a valid US phone number." };
  }
  await ensureSettings();
  await prisma.settings.update({ where: { id: 1 }, data: { brandName, themeId, callbackPhone: phone } });
  invalidateSettings();
  revalidatePath("/", "layout");
  return { ok: true, message: "Branding saved" };
}

/* ---------------- Leads & blocking ---------------- */

export async function resendLead(id: string): Promise<ActionResult> {
  await requireAdmin();
  const result = await deliverLead(id, { retries: 0 });
  revalidatePath("/admin/leads");
  return result.ok ? { ok: true, message: `Delivered (${result.status})` } : { ok: false, error: result.error };
}

export async function blockLead(id: string): Promise<ActionResult> {
  await requireAdmin();
  const lead = await prisma.lead.findUnique({ where: { id }, select: { id: true, ip: true, phone: true } });
  if (!lead) return { ok: false, error: "Lead not found" };
  if (!lead.ip && !lead.phone) return { ok: false, error: "This lead has no IP or phone to block." };

  const existing = await prisma.blockedVisitor.findFirst({ where: { leadId: id } });
  if (existing) {
    await prisma.blockedVisitor.update({
      where: { id: existing.id },
      data: { ip: existing.ip ?? lead.ip, phone: existing.phone ?? lead.phone },
    });
  } else {
    await prisma.blockedVisitor.create({
      data: { ip: lead.ip, phone: lead.phone, reason: "Blocked by admin", leadId: id },
    });
  }
  revalidatePath("/admin/leads");
  revalidatePath("/admin/blocked");
  return { ok: true, message: "Blocked" };
}

/** Deletes the lead only. Any Blocked row for this person stays until it's removed on the Blocked tab. */
export async function deleteLead(id: string): Promise<ActionResult> {
  await requireAdmin();
  const { count } = await prisma.lead.deleteMany({ where: { id } });
  if (count === 0) return { ok: false, error: "Lead not found" };
  revalidatePath("/admin/leads");
  return { ok: true, message: "Lead deleted" };
}

export async function unblock(id: string): Promise<ActionResult> {
  await requireAdmin();
  await prisma.blockedVisitor.deleteMany({ where: { id } });
  revalidatePath("/admin/blocked");
  revalidatePath("/admin/leads");
  return { ok: true };
}
