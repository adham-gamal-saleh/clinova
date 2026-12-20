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
        brand: {
          DEFAULT: "#7B5238",
          coffee: "#4A2F1F",
          chocolate: "#3A2418",
          green: "#3B7565",
          gold: "#C9A24B",
        },
        cream: "#FAF6F1",
        sand: "#EFE5DA",
        card: "#FFFFFF",
        line: "#E2D3C4",
        inputline: "#C9B6A5",
        ink: "#2B1B12",
        muted: "#6B5446",
        ondark: "#EADBCB",
      },
      fontFamily: {
        sans: ["Tajawal", "Segoe UI", "Tahoma", "Arial", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(43, 27, 18, 0.04), 0 10px 30px -18px rgba(43, 27, 18, 0.18)",
        lift: "0 22px 48px -22px rgba(43, 27, 18, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
