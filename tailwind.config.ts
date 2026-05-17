import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        phantom: {
          void: "#030308",
          obsidian: "#06060f",
          graphite: "#0c0c14",
          steel: "#12121c",
          mist: "#1a1a28",
          violet: "#6b5cff",
          "violet-soft": "#8f84ff",
          cyan: "#2ee6ff",
          signal: "#1be0c4",
          danger: "#ff4d7d",
        },
      },
      boxShadow: {
        glow: "0 0 32px rgba(107,92,255,0.35)",
        "glow-cyan": "0 0 24px rgba(46,230,255,0.28)",
      },
      backgroundImage: {
        "noise":
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.95' stitchTiles='stitch' type='fractalNoise' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' fill='black' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E\")",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;
