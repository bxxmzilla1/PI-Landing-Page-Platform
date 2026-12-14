"use client";

import { useEffect, useRef, useState } from "react";
import Mascot from "./Mascot";
import QuizArt from "./QuizArt";
import AnswerIcon, { chipColors } from "./AnswerIcon";
import {
  CONTACT_PROMPT,
  QUESTIONS,
  REACTIONS,
  REACTION_MS,
  STATE_QUESTION,
  type AnswerMap,
  type QuizOption,
  type QuizQuestion,
} from "@/lib/quiz";
import { searchStates } from "@/lib/states";
import { CONSENT_VERSION, consentText } from "@/lib/consent";
import type { ThemeColors } from "@/lib/themes";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    oaiq?: (...args: unknown[]) => void;
  }
}

type Props = {
  brand: string;
  theme: ThemeColors;
  callbackPhone: string | null;
  callbackPhoneDisplay: string | null;
  detectedState: string | null;
  initiallyBlocked: boolean;
};

/** -1 disqualified, 0 start, 1-6 questions, 7 state, 8 contact, 9 done */
type Step = number;
const STATE_STEP = QUESTIONS.length + 1;
const CONTACT_STEP = QUESTIONS.length + 2;
const DONE_STEP = QUESTIONS.length + 3;
const TOTAL = CONTACT_STEP;

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"];

function newEventId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatUsPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function track(event: string, params: object = {}, eventId?: string) {
  window.fbq?.("track", event, params, eventId ? { eventID: eventId } : undefined);
}

export default function Quiz(props: Props) {
  const { brand, theme: c } = props;
  const [step, setStep] = useState<Step>(props.initiallyBlocked ? -1 : 0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [reacting, setReacting] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [usState, setUsState] = useState<string | null>(props.detectedState);
  const [stateChanged, setStateChanged] = useState(false);
  const [query, setQuery] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tracking = useRef<{ utm: Record<string, string>; fbclid: string | null }>({ utm: {}, fbclid: null });
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    for (const k of UTM_KEYS) {
      const v = qs.get(k);
      if (v) utm[k] = v.slice(0, 200);
    }
    tracking.current = { utm, fbclid: qs.get("fbclid")?.slice(0, 500) ?? null };
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const question: QuizQuestion | null = step >= 1 && step <= QUESTIONS.length ? QUESTIONS[step - 1] : null;
  const inQuiz = step >= 1 && step <= CONTACT_STEP;
  const pct = Math.round((Math.max(step - 1 + (reacting ? 1 : 0), 0) / TOTAL) * 100);
  const title = question ? question.title : step === STATE_STEP ? STATE_QUESTION : step === CONTACT_STEP ? CONTACT_PROMPT : "";

  function react(pickedLabel: string | null, next: Step) {
    if (reacting) return;
    setReacting(REACTIONS[(step - 1) % REACTIONS.length]);
    setPicked(pickedLabel);
    timer.current = setTimeout(() => {
      setReacting(null);
      setPicked(null);
      setStep(next);
    }, REACTION_MS);
  }

  function pick(q: QuizQuestion, opt: QuizOption) {
    if (reacting) return;
    const next = { ...answers, [q.key]: opt.label };
    // Drop answers after this question so a re-answer after Back stays consistent
    const idx = QUESTIONS.indexOf(q);
    for (const later of QUESTIONS.slice(idx + 1)) delete next[later.key];
    setAnswers(next);

    if (opt.disqualify) {
      setStep(-1);
      fetch("/api/dq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: next, pageUrl: window.location.href, ...tracking.current }),
        keepalive: true,
      }).catch(() => {});
      return;
    }
    react(opt.label, step + 1);
  }

  function back() {
    if (timer.current) clearTimeout(timer.current);
    setReacting(null);
    setPicked(null);
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  function start() {
    setStep(1);
    track("ViewContent");
  }

  async function submit() {
    if (!consent || submitting) return;
    setError(null);
    if (fullName.trim().length < 2 || !/[a-z]/i.test(fullName)) {
      setError("Please enter your full name.");
      return;
    }
    if (phone.replace(/\D/g, "").length !== 10) {
      setError("Please enter a 10-digit US mobile number.");
      return;
    }
    setSubmitting(true);
    const eventId = newEventId();
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          state: usState,
          fullName: fullName.trim(),
          phone,
          consent: true,
          consentVersion: CONSENT_VERSION,
          consentText: consentText(brand),
          pageUrl: window.location.href,
          eventId,
          ...tracking.current,
          // TrustedForm / Jornaya: add the certificate URL or LeadiD token here, e.g.
          // trustedFormCertUrl: (document.getElementById("xxTrustedFormCertUrl_0") as HTMLInputElement | null)?.value,
          // jornayaLeadId: (document.getElementById("leadid_token") as HTMLInputElement | null)?.value,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; error?: string };
      if (res.ok && data.ok) {
        track("Lead", {}, eventId);
        window.oaiq?.("measure", "lead_created", { type: "customer_action" }, { event_id: eventId });
        setStep(DONE_STEP);
        return;
      }
      if (data.code === "blocked" || data.code === "disqualified") {
        setStep(-1);
        return;
      }
      setError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const stateResults = searchStates(query);
  const dimmed = reacting ? 0.35 : 1;

  return (
    <>
      {inQuiz && (
        <div style={{ padding: "12px 20px 0", display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={back}
            aria-label="Back"
            style={{ width: 44, height: 44, flexShrink: 0, background: "none", border: "none", padding: 0, color: "#8592A3", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            style={{ flex: 1, height: 14, background: "#E8EDF3", borderRadius: 999, overflow: "hidden" }}
          >
            <div style={{ height: 14, width: `${pct}%`, background: "var(--c-main)", borderRadius: 999, transition: "width .4s ease" }} />
          </div>
        </div>
      )}

      <main
        ref={mainRef}
        style={{ flex: 1, display: "flex", flexDirection: "column", padding: "24px 20px", gap: 20, overflowX: "hidden", overflowY: "auto" }}
      >
        {step === 0 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 18, paddingTop: 24 }}>
            <Mascot expression="waving" colors={c} className="pop" label="Friendly lawyer mascot waving" />
            <h1 className="rise" style={{ margin: 0, fontSize: 30, fontWeight: 800, lineHeight: 1.15, letterSpacing: "-.02em" }}>
              Hurt in an accident that wasn&apos;t your fault?
            </h1>
            <p className="rise" style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: "#3E4E64" }}>
              Answer a few quick questions to see if you may qualify for a free case review with a local injury attorney.
            </p>
            <button type="button" className="btn btn-primary rise" onClick={start} style={{ width: "100%", height: 58, marginTop: 8, letterSpacing: ".02em" }}>
              Get started
            </button>
          </div>
        )}

        {inQuiz && (
          <div key={step} style={{ display: "flex", flexDirection: "column", gap: 16, position: "relative" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
              <Mascot expression={reacting ? "nodding" : "listening"} colors={c} />
              <div
                className={reacting ? "soft" : "pop"}
                aria-live="polite"
                style={{
                  flex: 1,
                  position: "relative",
                  background: reacting ? "var(--c-tint)" : "#FFFFFF",
                  border: `2px solid ${reacting ? "var(--c-light)" : "#E3E8EF"}`,
                  borderRadius: 18,
                  padding: "14px 16px",
                  transition: "background .2s, border-color .2s",
                }}
              >
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, lineHeight: 1.3, color: reacting ? "var(--c-deeper)" : "#13233A" }}>
                  {reacting ?? title}
                </h1>
              </div>
            </div>

            {step !== CONTACT_STEP && (
              <div className="rise" style={{ height: 96, display: "flex", justifyContent: "center" }}>
                <QuizArt art={question ? question.art : "pin"} c={c} />
              </div>
            )}

            {question && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, opacity: dimmed, pointerEvents: reacting ? "none" : "auto", transition: "opacity .5s ease" }}>
                {question.options.map((o) => {
                  const on = picked === o.label;
                  const [chip, ink] = chipColors(o.icon, c);
                  return (
                    <button
                      key={o.label}
                      type="button"
                      className="opt rise"
                      onClick={() => pick(question, o)}
                      aria-pressed={on}
                      style={{
                        minHeight: 60,
                        padding: "8px 14px",
                        background: on ? "var(--c-tint)" : "#FFFFFF",
                        border: `2px solid ${on ? "var(--c-main)" : "#E3E8EF"}`,
                        borderBottomWidth: 4,
                        borderRadius: 16,
                        fontSize: 17,
                        fontWeight: 700,
                        color: "#13233A",
                        textAlign: "left",
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
                      }}
                    >
                      <span
                        className="chip"
                        style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 12, background: chip, color: ink, display: "flex", alignItems: "center", justifyContent: "center" }}
                      >
                        <AnswerIcon icon={o.icon} />
                      </span>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            )}

            {step === STATE_STEP && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, opacity: dimmed, pointerEvents: reacting ? "none" : "auto", transition: "opacity .5s ease" }}>
                {usState && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      minHeight: 60,
                      padding: "8px 14px",
                      boxSizing: "border-box",
                      border: "2px solid var(--c-main)",
                      borderBottomWidth: 4,
                      borderRadius: 16,
                      background: "var(--c-tint)",
                    }}
                  >
                    <span style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 12, background: "#FFFFFF", color: "var(--c-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--c-dark)" }}>{stateChanged || !props.detectedState ? "Your state" : "Detected from your location"}</div>
                      <div style={{ fontSize: 18, fontWeight: 800 }}>{usState}</div>
                    </div>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" style={{ stroke: "var(--c-primary)" }} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  </div>
                )}
                <label htmlFor="st" style={{ fontSize: 14, fontWeight: 700, color: "#3E4E64", marginTop: 4 }}>
                  {usState ? "Not right? Search for your state" : "Search for your state"}
                </label>
                <div style={{ position: "relative", marginTop: -4 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8592A3" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ position: "absolute", left: 14, top: 17 }}>
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-4-4" />
                  </svg>
                  <input
                    id="st"
                    type="search"
                    autoComplete="off"
                    className="field"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type a state, e.g. Florida"
                    style={{ width: "100%", height: 54, padding: "0 14px 0 44px" }}
                  />
                </div>
                {stateResults.length > 0 && (
                  <div className="rise" style={{ display: "flex", flexDirection: "column", border: "2px solid #E3E8EF", borderRadius: 14, overflow: "hidden", marginTop: -4 }}>
                    {stateResults.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="opt"
                        onClick={() => {
                          setUsState(n);
                          setQuery("");
                          setStateChanged(true);
                        }}
                        style={{ height: 48, padding: "0 16px", textAlign: "left", background: "#FFFFFF", border: "none", borderBottom: "1px solid #EEF2F6", fontSize: 16, fontWeight: 700, color: "#13233A" }}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                )}
                {query.trim() && stateResults.length === 0 && (
                  <p style={{ margin: "-4px 0 0", fontSize: 14, color: "#4A5A70" }}>No state matches that. Check the spelling?</p>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => usState && react(null, CONTACT_STEP)}
                  disabled={!usState}
                  style={{ height: 58 }}
                >
                  Continue
                </button>
              </div>
            )}

            {step === CONTACT_STEP && (
              <form
                className="rise"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                {/* TrustedForm / Jornaya: drop their script tag in app/(site)/layout.tsx (and allow its domain
                    in the CSP in middleware.ts). Their hidden input lands inside this form; read it in submit(). */}
                <label htmlFor="nm" style={{ fontSize: 14, fontWeight: 700, color: "#3E4E64" }}>
                  Full name
                </label>
                <input
                  id="nm"
                  type="text"
                  autoComplete="name"
                  className="field"
                  placeholder="Jane Smith"
                  value={fullName}
                  maxLength={120}
                  onChange={(e) => setFullName(e.target.value)}
                  style={{ height: 54, marginTop: -8, padding: "0 14px" }}
                />
                <label htmlFor="ph" style={{ fontSize: 14, fontWeight: 700, color: "#3E4E64" }}>
                  Mobile phone
                </label>
                <input
                  id="ph"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="field"
                  placeholder="(555) 555-0123"
                  value={phone}
                  onChange={(e) => setPhone(formatUsPhone(e.target.value))}
                  style={{ height: 54, marginTop: -8, padding: "0 14px" }}
                />
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <input
                    id="cs"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    style={{ width: 22, height: 22, margin: "2px 0 0", flexShrink: 0, accentColor: "var(--c-primary)" }}
                  />
                  <label htmlFor="cs" style={{ fontSize: 11.5, lineHeight: 1.45, color: "#4A5A70" }}>
                    <ConsentLabel brand={brand} />
                  </label>
                </div>
                {error && (
                  <p role="alert" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#B91C1C" }}>
                    {error}
                  </p>
                )}
                <button type="submit" className="btn btn-primary" disabled={!consent || submitting} style={{ height: 58 }}>
                  {submitting ? "Sending..." : "Get my case review"}
                </button>
              </form>
            )}
          </div>
        )}

        {step === DONE_STEP && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center", textAlign: "center", paddingTop: 32 }}>
            <Mascot expression="calling" colors={c} label="Mascot making a phone call" />
            <h1 className="rise" style={{ margin: 0, fontSize: 28, fontWeight: 800, lineHeight: 1.2 }}>
              We&apos;re calling you now
              <span className="dots" aria-hidden="true">
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </h1>
            <p className="rise" style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: "#3E4E64" }}>
              Keep your phone close. A specialist will call in the next minute to confirm a few details and connect you with an attorney&apos;s team.
            </p>
            {props.callbackPhone && (
              <a
                className="rise"
                href={`tel:${props.callbackPhone}`}
                style={{
                  width: "100%",
                  height: 58,
                  boxSizing: "border-box",
                  borderRadius: 16,
                  border: "2px solid #E3E8EF",
                  borderBottomWidth: 4,
                  color: "var(--c-dark)",
                  fontSize: 17,
                  fontWeight: 800,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                Can&apos;t wait? Call {props.callbackPhoneDisplay}
              </a>
            )}
          </div>
        )}

        {step === -1 && (
          <div className="rise" style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 40, textAlign: "center" }}>
            <Mascot expression="goodbye" colors={c} label="Mascot waving goodbye" />
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, lineHeight: 1.2 }}>Thanks for checking</h1>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: "#3E4E64" }}>
              Based on your answers, we&apos;re not able to match you with an attorney.
            </p>
          </div>
        )}
      </main>
    </>
  );
}

function ConsentLabel({ brand }: { brand: string }) {
  const text = consentText(brand);
  const cut = text.lastIndexOf("Privacy Policy and Terms.");
  return (
    <>
      {text.slice(0, cut)}
      <a href="/privacy" target="_blank" rel="noopener">
        Privacy Policy
      </a>{" "}
      and{" "}
      <a href="/terms" target="_blank" rel="noopener">
        Terms
      </a>
      .
    </>
  );
}
