import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#060b1f",
          900: "#0a1230",
          800: "#101c47",
          700: "#1a2a63",
        },
        gold: { DEFAULT: "#ffc83d", dark: "#e0a800" },
        neon: { DEFAULT: "#22d3ee", pink: "#f472b6" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      keyframes: {
        pop: {
          "0%": { transform: "scale(0.85)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        fade: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
      },
      animation: {
        pop: "pop 0.3s ease-out",
        fade: "fade 0.25s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
