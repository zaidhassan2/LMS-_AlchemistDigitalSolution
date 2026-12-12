/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        electric: "var(--electric)",
        "electric-50": "var(--electric-50)",
        volt: "var(--volt)",
        ink: "var(--ink)",
        graphite: "var(--graphite)",
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        sky: "var(--sky)",
        line: "var(--line)",
        text: "var(--text)",
        muted: "var(--muted)",
        "mint-bg": "var(--mint-bg)",
        mint: "var(--mint)",
        "butter-bg": "var(--butter-bg)",
        butter: "var(--butter)",
        "rose-bg": "var(--rose-bg)",
        rose: "var(--rose)",
        "lilac-bg": "var(--lilac-bg)",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        heading: ["var(--font-outfit)", "sans-serif"],
        sans: ["var(--font-jakarta)", "sans-serif"],
      },
      borderRadius: {
        frame: "28px",
        panel: "24px",
        widget: "18px",
        row: "14px",
        pill: "999px",
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(16, 24, 40, 0.05)",
      },
    },
  },
  plugins: [],
};
