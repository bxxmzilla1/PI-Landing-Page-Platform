import type { ArtKey } from "@/lib/quiz";
import type { ThemeColors } from "@/lib/themes";

const INK = "#13233A";

export default function QuizArt({ art, c }: { art: ArtKey; c: ThemeColors }) {
  switch (art) {
    case "cal":
      return (
        <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
          <g className="sway">
            <rect x="30" y="14" width="60" height="68" rx="10" fill="#FFFFFF" stroke={c.main} strokeWidth="3" />
            <path d="M30 24 a10 10 0 0 1 10 -10 h40 a10 10 0 0 1 10 10 v8 h-60z" fill={c.main} />
            <path d="M44 8 v12 M76 8 v12" stroke={c.deeper} strokeWidth="4" strokeLinecap="round" />
            <text x="60" y="68" textAnchor="middle" fontSize="26" fontWeight="800" fill={INK} fontFamily="var(--font-jakarta), sans-serif">
              12
            </text>
            <rect className="pageflip" x="33" y="34" width="54" height="45" rx="6" fill={c.tint} />
          </g>
        </svg>
      );
    case "car":
      return (
        <svg width="200" height="96" viewBox="0 0 200 96" aria-hidden="true">
          <path className="road" d="M0 84 H200" stroke="#CBD5E1" strokeWidth="4" strokeDasharray="14 10" strokeLinecap="round" />
          <g className="bump">
            <path d="M62 62 l10 -20 h44 l14 20 h12 a6 6 0 0 1 6 6 v6 h-94 v-6 a6 6 0 0 1 8 -6z" fill={c.main} />
            <path d="M78 46 h16 v14 h-23z M100 46 h14 l10 14 h-24z" fill={c.light} />
            <circle cx="78" cy="76" r="9" fill={INK} />
            <circle cx="78" cy="76" r="3.5" fill="#E2E8F0" />
            <circle cx="128" cy="76" r="9" fill={INK} />
            <circle cx="128" cy="76" r="3.5" fill="#E2E8F0" />
          </g>
        </svg>
      );
    case "heart":
      return (
        <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
          <g className="beat">
            <path d="M60 84 C18 56 26 18 50 22 C56 23 60 30 60 30 C60 30 64 23 70 22 C94 18 102 56 60 84Z" fill="#F87171" />
            <g transform="rotate(-30 60 50)">
              <rect x="34" y="42" width="52" height="16" rx="8" fill="#FDE68A" />
              <rect x="52" y="42" width="16" height="16" fill="#FCD34D" />
            </g>
          </g>
        </svg>
      );
    case "med":
      return (
        <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
          <circle className="ring" cx="60" cy="48" r="34" fill="none" stroke="#FCA5A5" strokeWidth="4" />
          <circle cx="60" cy="48" r="32" fill="#FFFFFF" stroke="#FECACA" strokeWidth="3" />
          <path className="beat" d="M52 28 h16 v12 h12 v16 h-12 v12 h-16 v-12 h-12 v-16 h12z" fill="#EF4444" />
        </svg>
      );
    case "scale":
      return (
        <svg width="140" height="96" viewBox="0 0 140 96" aria-hidden="true">
          <path d="M70 22 v60 M50 84 h40" stroke={c.deeper} strokeWidth="5" strokeLinecap="round" />
          <g className="tilt">
            <path d="M26 26 h88" stroke={c.deeper} strokeWidth="5" strokeLinecap="round" />
            <path d="M26 26 l-12 26 h24z M114 26 l-12 26 h24z" fill="none" stroke={c.main} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M12 52 a14 8 0 0 0 28 0z M100 52 a14 8 0 0 0 28 0z" fill={c.main} />
          </g>
          <circle cx="70" cy="20" r="6" fill="#F59E0B" />
        </svg>
      );
    case "brief":
      return (
        <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
          <ellipse cx="60" cy="90" rx="30" ry="4" fill="#E3E8EF" />
          <g className="bounce">
            <path d="M48 30 v-8 a4 4 0 0 1 4 -4 h16 a4 4 0 0 1 4 4 v8" fill="none" stroke="#78350F" strokeWidth="5" />
            <rect x="22" y="30" width="76" height="52" rx="10" fill="#B45309" />
            <path d="M22 50 h76" stroke="#78350F" strokeWidth="3" />
            <rect x="52" y="44" width="16" height="12" rx="3" fill="#FCD34D" />
          </g>
        </svg>
      );
    case "pin":
      return (
        <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
          <ellipse className="shadow" cx="60" cy="88" rx="18" ry="4" fill="#CBD5E1" />
          <g className="drop">
            <path d="M60 84 C40 58 36 48 36 38 a24 24 0 0 1 48 0 c0 10 -4 20 -24 46z" fill={c.main} />
            <circle cx="60" cy="38" r="9" fill="#FFFFFF" />
          </g>
        </svg>
      );
  }
}
