/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["Manrope", "Segoe UI", "sans-serif"],
      },
      colors: {
        ink: {
          950: "#14110f",
          900: "#1c1917",
          700: "#44403c",
          500: "#78716c",
        },
        campus: {
          50: "#f3faf7",
          100: "#d8f0e6",
          500: "#0f766e",
          600: "#0d5f59",
          800: "#134e4a",
        },
        ember: {
          400: "#f5b942",
          500: "#e8a317",
        },
      },
      boxShadow: {
        card: "0 16px 40px -24px rgba(20, 17, 15, 0.35)",
      },
    },
  },
  plugins: [],
};
