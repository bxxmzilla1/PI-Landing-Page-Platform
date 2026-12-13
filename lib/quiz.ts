/**
 * Quiz content. Edit questions, answers, icons and disqualifying answers here.
 * The server re-checks every answer against this file, so changes apply to both
 * the landing page and the lead API.
 */

export type IconKey =
  | "cal"
  | "wait"
  | "car"
  | "truck"
  | "moto"
  | "ride"
  | "walk"
  | "yes"
  | "users"
  | "no"
  | "er"
  | "doc"
  | "chiro"
  | "q"
  | "partly";

export type ArtKey = "cal" | "car" | "heart" | "med" | "scale" | "brief" | "pin";

export type QuestionKey = "when" | "type" | "injured" | "treatment" | "fault" | "lawyer";

export type QuizOption = { label: string; icon: IconKey; disqualify?: boolean };

export type QuizQuestion = {
  key: QuestionKey;
  /** Lead column this answer is copied to. */
  field: "accidentWhen" | "accidentType" | "injured" | "treatment" | "fault" | "lawyerStatus";
  art: ArtKey;
  title: string;
  options: QuizOption[];
};

export const QUESTIONS: QuizQuestion[] = [
  {
    key: "when",
    field: "accidentWhen",
    art: "cal",
    title: "When did the accident happen?",
    options: [
      { label: "In the last 30 days", icon: "cal" },
      { label: "1 to 3 months ago", icon: "cal" },
      { label: "3 to 6 months ago", icon: "cal" },
      { label: "6 to 12 months ago", icon: "cal" },
      { label: "Over a year ago", icon: "wait", disqualify: true },
    ],
  },
  {
    key: "type",
    field: "accidentType",
    art: "car",
    title: "What kind of accident was it?",
    options: [
      { label: "Car", icon: "car" },
      { label: "Truck or 18-wheeler", icon: "truck" },
      { label: "Motorcycle", icon: "moto" },
      { label: "Rideshare (Uber / Lyft)", icon: "ride" },
      { label: "Pedestrian or bicycle", icon: "walk" },
    ],
  },
  {
    key: "injured",
    field: "injured",
    art: "heart",
    title: "Was anyone hurt?",
    options: [
      { label: "Yes, I was hurt", icon: "yes" },
      { label: "A passenger was hurt", icon: "users" },
      { label: "No one was hurt", icon: "no", disqualify: true },
    ],
  },
  {
    key: "treatment",
    field: "treatment",
    art: "med",
    title: "Have you seen a doctor for your injuries?",
    options: [
      { label: "ER or hospital", icon: "er" },
      { label: "Urgent care or doctor", icon: "doc" },
      { label: "Chiropractor or physical therapy", icon: "chiro" },
      { label: "Not yet, but I'm still in pain", icon: "wait" },
    ],
  },
  {
    key: "fault",
    field: "fault",
    art: "scale",
    title: "Who caused the accident?",
    options: [
      { label: "The other driver", icon: "car" },
      { label: "I'm not sure", icon: "q" },
      { label: "It was partly me", icon: "partly" },
      { label: "It was my fault", icon: "no", disqualify: true },
    ],
  },
  {
    key: "lawyer",
    field: "lawyerStatus",
    art: "brief",
    title: "Have you hired a lawyer for this accident?",
    options: [
      { label: "No, not yet", icon: "no" },
      { label: "I talked to one but didn't sign", icon: "q" },
      { label: "Yes, I signed with one", icon: "yes", disqualify: true },
    ],
  },
];

export const STATE_QUESTION = "What state did it happen in?";
export const CONTACT_PROMPT = "Good news! Where should we call you?";

/** Shown in the speech bubble for ~2.2s after each answer, in step order. */
export const REACTIONS = [
  "I'm sorry that happened.",
  "Okay, I hear you.",
  "I'm so sorry. That must be hard.",
  "Thank you, that really helps.",
  "Understood.",
  "Thank you. Almost done.",
  "Thanks. One last step.",
];

export const REACTION_MS = 2200;

export type AnswerMap = Partial<Record<QuestionKey, string>>;

export type AnswerRecord = { questionKey: string; question: string; answer: string };

export function findOption(key: QuestionKey, label: string): QuizOption | undefined {
  return QUESTIONS.find((q) => q.key === key)?.options.find((o) => o.label === label);
}

/**
 * Validates answers in question order. Returns the answered prefix, or an error
 * if an answer is unknown, a question was skipped, or answers continue past a
 * disqualifying one.
 */
export function evaluateAnswers(answers: AnswerMap):
  | { ok: true; records: AnswerRecord[]; disqualifiedBy: { key: QuestionKey; answer: string } | null; complete: boolean }
  | { ok: false; error: string } {
  const records: AnswerRecord[] = [];
  let disqualifiedBy: { key: QuestionKey; answer: string } | null = null;
  let gap = false;

  for (const q of QUESTIONS) {
    const a = answers[q.key];
    if (a === undefined) {
      gap = true;
      continue;
    }
    if (gap) return { ok: false, error: `Question "${q.key}" answered after a skipped question` };
    if (disqualifiedBy) return { ok: false, error: "Answers continue after a disqualifying answer" };
    const opt = q.options.find((o) => o.label === a);
    if (!opt) return { ok: false, error: `Unknown answer for "${q.key}"` };
    records.push({ questionKey: q.key, question: q.title, answer: a });
    if (opt.disqualify) disqualifiedBy = { key: q.key, answer: a };
  }

  return { ok: true, records, disqualifiedBy, complete: records.length === QUESTIONS.length };
}

export function answerColumns(answers: AnswerMap) {
  const out: Partial<Record<QuizQuestion["field"], string>> = {};
  for (const q of QUESTIONS) {
    const a = answers[q.key];
    if (a !== undefined) out[q.field] = a;
  }
  return out;
}
