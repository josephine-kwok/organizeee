module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        blush: { 50: "#FFF7F4", 100: "#FCEBE6", 200: "#F8D9D1", 300: "#F0BCB1", 400: "#E49C93", 500: "#D4847E", 600: "#BC6A64" },
        ink: { DEFAULT: "#4A2C2A", soft: "#8A6A66" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: { soft: "0 6px 24px -10px rgba(188,106,100,.35)" },
    },
  },
  plugins: [],
};
