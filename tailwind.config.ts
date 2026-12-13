import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#13233A",
        body: "#3E4E64",
        muted: "#4A5A70",
        line: "#E3E8EF",
        field: "#D5DCE5",
        canvas: "#F6F8FB",
        primary: "var(--c-primary)",
        main: "var(--c-main)",
        dark: "var(--c-dark)",
        deeper: "var(--c-deeper)",
        light: "var(--c-light)",
        tint: "var(--c-tint)",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
