import type { ThemeColors } from "@/lib/themes";

export type MascotExpression = "waving" | "listening" | "nodding" | "writing" | "calling" | "goodbye";

type Props = {
  expression: MascotExpression;
  colors: Pick<ThemeColors, "main" | "deeper" | "light">;
  /** Rendered width in px. Height keeps the reference aspect ratio. */
  size?: number;
  className?: string;
  /** Accessible label. Decorative (aria-hidden) when omitted. */
  label?: string;
};

const INK = "#13233A";

function Body({ c }: { c: Props["colors"] }) {
  return (
    <>
      <rect x="16" y="22" width="92" height="104" rx="46" fill={c.main} />
      <ellipse cx="62" cy="98" rx="28" ry="20" fill={c.light} />
      <circle cx="46" cy="50" r="12" fill="#FFFFFF" stroke={c.deeper} strokeWidth="3" />
      <circle cx="78" cy="50" r="12" fill="#FFFFFF" stroke={c.deeper} strokeWidth="3" />
      <path d="M58 50 h8" stroke={c.deeper} strokeWidth="3" />
    </>
  );
}

function Bowtie({ c, y = 76, knot = false }: { c: Props["colors"]; y?: number; knot?: boolean }) {
  return (
    <>
      <path d={`M50 ${y} l12 6 -12 6z M74 ${y} l-12 6 12 6z`} fill={c.deeper} />
      {knot && <circle cx="62" cy={y + 6} r="3.5" fill={c.deeper} />}
    </>
  );
}

function a11y(label?: string) {
  return label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true as const };
}

export default function Mascot({ expression, colors: c, size, className, label }: Props) {
  switch (expression) {
    case "waving": {
      const w = size ?? 150;
      return (
        <svg className={className} width={w} height={(w * 160) / 150} viewBox="0 0 130 140" {...a11y(label)}>
          <ellipse cx="62" cy="132" rx="34" ry="5" fill="#E3E8EF" />
          <g className="bob">
            <path className="wave" d="M104 74 q16 -8 14 -30" stroke={c.main} strokeWidth="10" strokeLinecap="round" fill="none" />
            <circle cx="118" cy="40" r="8" fill={c.main} />
            <path d="M20 80 q-10 12 -6 24" stroke={c.main} strokeWidth="10" strokeLinecap="round" fill="none" />
            <rect x="2" y="102" width="22" height="16" rx="3" fill="#92400E" />
            <path d="M9 102 v-4 h8 v4" stroke="#92400E" strokeWidth="2.5" fill="none" />
            <Body c={c} />
            <g className="blink">
              <circle cx="47" cy="51" r="5" fill={INK} />
              <circle cx="79" cy="51" r="5" fill={INK} />
            </g>
            <circle cx="36" cy="68" r="5" fill="#F9A8D4" opacity=".7" />
            <circle cx="88" cy="68" r="5" fill="#F9A8D4" opacity=".7" />
            <path d="M53 66 q9 8 18 0" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <Bowtie c={c} knot />
          </g>
        </svg>
      );
    }

    case "listening":
    case "nodding":
    case "writing": {
      const serious = expression === "nodding";
      const scribbling = expression !== "listening";
      const w = size ?? 84;
      return (
        <svg
          className={[serious ? "nod" : "listen", className].filter(Boolean).join(" ")}
          width={w}
          height={(w * 90) / 84}
          viewBox="0 0 130 140"
          style={{ flexShrink: 0, position: "relative", zIndex: 2, overflow: "visible" }}
          {...a11y(label)}
        >
          <Body c={c} />
          {serious ? (
            <>
              <g>
                <circle cx="47" cy="53" r="4.5" fill={INK} />
                <circle cx="79" cy="53" r="4.5" fill={INK} />
              </g>
              <path d="M35 33 l18 2 M89 33 l-18 2" stroke={c.deeper} strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M55 68 h14" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <g className="blink">
                <circle cx="47" cy="52" r="5" fill={INK} />
                <circle cx="79" cy="52" r="5" fill={INK} />
              </g>
              <path d="M35 36 l18 -6 M89 36 l-18 -6" stroke={c.deeper} strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M56 68 q6 -3 12 0" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            </>
          )}
          <Bowtie c={c} />
          <rect x="38" y="88" width="48" height="48" rx="5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" />
          <rect x="53" y="84" width="18" height="8" rx="2" fill="#64748B" />
          <path d="M45 100 h30 M45 108 h26 M45 116 h28 M45 124 h18" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
          <path
            className={scribbling ? "ink" : "noink"}
            d="M45 100 h30 M45 108 h26 M45 116 h28 M45 124 h18"
            stroke={c.main}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <g className={scribbling ? "scribble" : "hover"}>
            <g transform="rotate(35 96 104)">
              <rect x="92" y="86" width="8" height="28" rx="2" fill="#FBBF24" />
              <rect x="92" y="82" width="8" height="6" rx="2" fill="#F472B6" />
              <path d="M92 114 l4 8 4 -8z" fill="#FDE68A" />
              <path d="M95 120 l1 2 1 -2z" fill={INK} />
            </g>
          </g>
        </svg>
      );
    }

    case "calling": {
      const w = size ?? 170;
      return (
        <svg className={className} width={w} height={(w * 150) / 170} viewBox="-10 0 170 145" {...a11y(label)}>
          <ellipse cx="62" cy="138" rx="34" ry="5" fill="#E3E8EF" />
          <g className="bob">
            <g transform="rotate(5 62 126)">
              <path d="M20 80 q-10 12 -6 24" stroke={c.main} strokeWidth="10" strokeLinecap="round" fill="none" />
              <Body c={c} />
              <g className="blink">
                <circle cx="50" cy="50" r="5" fill={INK} />
                <circle cx="82" cy="50" r="5" fill={INK} />
              </g>
              <circle cx="36" cy="68" r="5" fill="#F9A8D4" opacity=".7" />
              <ellipse className="talk" cx="64" cy="69" rx="6" ry="5" fill={INK} />
              <Bowtie c={c} y={78} />
              <g className="buzz">
                <rect x="100" y="30" width="18" height="32" rx="4" fill={INK} />
                <rect x="103" y="34" width="12" height="22" rx="2" fill="#60A5FA" />
              </g>
              <path d="M104 84 q18 -8 10 -26" stroke={c.main} strokeWidth="10" strokeLinecap="round" fill="none" />
            </g>
          </g>
          <path className="sig1" d="M130 34 q8 10 0 20" stroke={c.main} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path className="sig2" d="M138 27 q14 17 0 34" stroke={c.main} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path className="sig3" d="M146 20 q20 24 0 48" stroke={c.main} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    }

    case "goodbye": {
      const w = size ?? 140;
      return (
        <svg className={className} width={w} height={(w * 150) / 140} viewBox="0 0 130 140" style={{ alignSelf: "center" }} {...a11y(label)}>
          <ellipse cx="62" cy="134" rx="34" ry="5" fill="#E3E8EF" />
          <g className="bob">
            <path className="wave" d="M104 74 q16 -8 14 -30" stroke={c.main} strokeWidth="10" strokeLinecap="round" fill="none" />
            <circle cx="118" cy="40" r="8" fill={c.main} />
            <Body c={c} />
            <g className="blink">
              <circle cx="47" cy="52" r="4.5" fill={INK} />
              <circle cx="79" cy="52" r="4.5" fill={INK} />
            </g>
            <path d="M37 34 l16 2 M87 34 l-16 2" stroke={c.deeper} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M55 67 q7 4 14 0" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <Bowtie c={c} />
            <g transform="rotate(-14 22 108)">
              <rect x="4" y="86" width="30" height="40" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" />
              <rect x="13" y="82" width="12" height="7" rx="2" fill="#64748B" />
              <path d="M10 98 h18 M10 105 h14 M10 112 h16" stroke={c.main} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      );
    }
  }
}
