/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        leaf: {
          50: "#f3f9ef",
          100: "#e3f1da",
          200: "#c8e4b7",
          300: "#a2d08a",
          400: "#78b65a",
          500: "#559a39",
          600: "#3f7c2a",
          700: "#336123",
          800: "#2c4e20",
          900: "#26421e",
        },
        soil: {
          50: "#faf6ef",
          100: "#f1e7d4",
          200: "#e3cda6",
          300: "#d3ad72",
          400: "#c68f4b",
          500: "#b8763a",
          600: "#9d5c2f",
          700: "#7f462a",
          800: "#683a27",
          900: "#573123",
        },
        cream: "#fdfbf4",
        sun: "#f2b705",
      },
      fontFamily: {
        sans: ["Inter", "'Noto Sans Tamil'", "system-ui", "sans-serif"],
        tamil: ["'Noto Sans Tamil'", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 40px -24px rgba(38, 66, 30, 0.45)",
        card: "0 10px 30px -18px rgba(38, 66, 30, 0.35)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        float: "float 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
