import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "var(--font-devanagari)",
          "system-ui",
          "sans-serif",
        ],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      colors: {
        bharat: {
          navy: "#1E3A8A",
          ink: "#0F172A",
          slate: "#64748B",
          amber: "#D97706",
          border: "#E2E8F0",
          canvas: "#FAFAFA",
        },
      },
    },
  },
  plugins: [],
};

export default config;
