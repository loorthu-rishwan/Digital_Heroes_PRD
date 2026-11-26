import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        studio: {
          bg: "#F5F3ED",
          black: "#171717",
          orange: "#FF5A1F",
          gray: "#77766F",
          card: "#FFFFFF",
          border: "#E5E2DB",
          subtle: "#EBE7DC",
          charcoal: "#232220",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      borderRadius: {
        sm: "3px",
        DEFAULT: "4px",
        md: "6px",
        lg: "8px",
        xl: "12px",
      },
      boxShadow: {
        editorial: "0 1px 3px rgba(23, 23, 23, 0.05), 0 8px 24px -4px rgba(23, 23, 23, 0.04)",
        lifted: "0 12px 32px -8px rgba(23, 23, 23, 0.08)",
        sharp: "0 0 0 1px #E5E2DB, 0 4px 12px rgba(23, 23, 23, 0.04)",
      },
    },
  },
  plugins: [],
};
export default config;
