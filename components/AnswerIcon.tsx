import type { IconKey } from "@/lib/quiz";
import type { ThemeColors } from "@/lib/themes";

/** Chip background and icon color. Blue chips follow the site theme. */
export function chipColors(icon: IconKey, c: ThemeColors): [string, string] {
  switch (icon) {
    case "cal":
    case "car":
    case "doc":
      return [c.light, c.dark];
    case "q":
    case "partly":
      return ["#FEF3C7", "#B45309"];
    case "users":
    case "walk":
      return ["#F3E8FF", "#7E22CE"];
    case "yes":
      return ["#DCFCE7", "#15803D"];
    case "no":
    case "wait":
      return ["#F1F5F9", "#475569"];
    case "truck":
      return ["#E0E7FF", "#4338CA"];
    case "moto":
      return ["#FFEDD5", "#C2410C"];
    case "ride":
    case "chiro":
      return ["#CCFBF1", "#0F766E"];
    case "er":
      return ["#FEE2E2", "#B91C1C"];
  }
}

const base = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

export default function AnswerIcon({ icon }: { icon: IconKey }) {
  switch (icon) {
    case "yes":
      return <svg {...base} strokeWidth={2.6}><path d="M5 12l5 5 9-10" /></svg>;
    case "no":
      return <svg {...base} strokeWidth={2.6}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case "partly":
      return (
        <svg {...base} strokeLinecap={undefined} strokeLinejoin={undefined}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
        </svg>
      );
    case "car":
      return <svg {...base}><path d="M3 16v-3l2-5h14l2 5v3H3z" /><circle cx="7.5" cy="17" r="2" /><circle cx="16.5" cy="17" r="2" /></svg>;
    case "truck":
      return <svg {...base}><rect x="2" y="6" width="12" height="10" rx="1" /><path d="M14 9h4l3 3v4h-7z" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></svg>;
    case "moto":
      return <svg {...base}><circle cx="5" cy="16" r="3" /><circle cx="19" cy="16" r="3" /><path d="M5 16l4-6h5l5 6M13 10l2-3h3" /></svg>;
    case "ride":
      return <svg {...base}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>;
    case "walk":
      return <svg {...base}><circle cx="13" cy="4" r="2" /><path d="M10 22l2.5-7 3 3v4M12.5 15l-1-5-4 3M11.5 10l4.5 2" /></svg>;
    case "er":
      return <svg {...base}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M12 8v6M9 11h6" /></svg>;
    case "doc":
      return <svg {...base}><path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2" /><circle cx="18" cy="12" r="2" /></svg>;
    case "chiro":
      return <svg {...base}><path d="M12 3v18M8 6h8M7 10h10M8 14h8M9 18h6" /></svg>;
    case "q":
      return <svg {...base}><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01" /></svg>;
    case "users":
      return <svg {...base}><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14a5 5 0 0 1 5 5" /></svg>;
    case "cal":
      return <svg {...base}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
    case "wait":
      return <svg {...base}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
  }
}
