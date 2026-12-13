import { z } from "zod";

const answerMap = z
  .object({
    when: z.string().max(200),
    type: z.string().max(200),
    injured: z.string().max(200),
    treatment: z.string().max(200),
    fault: z.string().max(200),
    lawyer: z.string().max(200),
  })
  .partial()
  .strict();

const utm = z.record(z.string().max(40), z.string().max(200)).refine((o) => Object.keys(o).length <= 10, "Too many UTM keys");

const tracking = {
  pageUrl: z.string().max(2000).optional(),
  utm: utm.optional(),
  fbclid: z.string().max(500).nullish(),
};

export const dqSchema = z.object({ answers: answerMap, ...tracking });

export const leadSchema = z.object({
  answers: answerMap,
  state: z.string().max(40),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().max(40),
  consent: z.literal(true),
  consentVersion: z.string().max(40),
  consentText: z.string().max(2000).optional(),
  eventId: z.string().max(100).optional(),
  ...tracking,
});

export const trackSchema = z.object({
  event: z.literal("PageView"),
  eventId: z.string().min(8).max(100),
  url: z.string().max(2000).optional(),
});
