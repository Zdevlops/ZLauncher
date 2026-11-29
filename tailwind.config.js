/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#050507",
        sf: "#0A0A0D",
        sf2: "#101014",
        sf3: "#15151B",
        line: "#1B1B21",
        line2: "#2A2A33",
        tx: "#EDEDF0",
        mu: "#77778A",
        red: "#FF2438",
        red2: "#B3121F",
        red3: "#FF6474",
        ok: "#3FD07A",
      },
      fontFamily: {
        disp: ['"Barlow Condensed"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
    },
  },
  plugins: [],
};
