/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B0C0E",
        sf: "#101114",
        sf2: "#15171B",
        sf3: "#1B1E23",
        line: "#23262C",
        line2: "#33373F",
        tx: "#ECEDEF",
        mu: "#8B8F99",
        dim: "#61656E",
        red: "rgb(var(--acc-rgb) / <alpha-value>)",
        red2: "rgb(var(--acc2-rgb) / <alpha-value>)",
        red3: "rgb(var(--acc3-rgb) / <alpha-value>)",
        ok: "#57C785",
      },
      fontFamily: {
        disp: ['"Barlow Condensed"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      borderRadius: {
        ctl: "8px",
        panel: "12px",
      },
    },
  },
  plugins: [],
};