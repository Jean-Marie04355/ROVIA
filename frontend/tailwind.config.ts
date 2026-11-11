import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        rovia: {
          red: "#E11D48",
          coral: "#F43F5E",
          orange: "#F97316",
          blue: "#2563EB",
          sky: "#0284C7",
          dark: "#0F172A",
          muted: "#64748B",
          light: "#F8FAFC",
          card: "#FFFFFF",
          border: "#E2E8F0",
        },
      },
      boxShadow: {
        yango: "0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)",
        "yango-elevated": "0 20px 35px -10px rgba(15, 23, 42, 0.14), 0 10px 15px -8px rgba(15, 23, 42, 0.08)",
        "yango-sheet": "0 -10px 30px -5px rgba(15, 23, 42, 0.12)",
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { transform: "scale(1)", opacity: "0.9" },
          "50%": { transform: "scale(1.3)", opacity: "0.2" },
        },
        driveRoute: {
          "0%": { strokeDashoffset: "100" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      animation: {
        "pulse-glow": "pulseGlow 2s infinite ease-in-out",
        "drive-route": "driveRoute 3s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
