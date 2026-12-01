/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Plus Jakarta Sans", "Manrope", "Segoe UI", "sans-serif"],
        sans: ["Plus Jakarta Sans", "Manrope", "Segoe UI", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#eef2ff",
          100: "#e0e7ff",
          500: "#6366f1",
          600: "#5a32fa",
          700: "#4822e0",
        },
        // Mapped legacy tokens to your HelpKart home page palette so older pages instantly harmonize
        ink: {
          950: "#090d16",
          900: "#0f172a",
          700: "#334155",
          500: "#64748b",
        },
        campus: {
          50: "#eef2ff",
          100: "#e0e7ff",
          500: "#5a32fa",
          600: "#5a32fa",
          800: "#3730a3",
        },
        ember: {
          400: "#fbbf24",
          500: "#f59e0b",
        },
      },
      boxShadow: {
        card: "0 8px 30px rgba(15, 23, 42, 0.05)",
        brand: "0 12px 28px -8px rgba(90, 50, 250, 0.35)",
      },
    },
  },
  plugins: [],
};
