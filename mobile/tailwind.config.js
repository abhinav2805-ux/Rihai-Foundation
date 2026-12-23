/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Tokens from design/rihai_monolith_legal/DESIGN.md. Keep in sync with src/theme/colors.ts.
      colors: {
        ink: "#000000",
        foreground: "#171717",
        secondary: "#525252",
        muted: "#737373",
        line: "#E5E5E5",
        disabled: "#D4D4D4",
        canvas: "#FAFAFA",
        subtle: "#F5F5F5",
        danger: "#BA1A1A",
      },
      fontFamily: {
        inter: ["Inter_400Regular"],
        "inter-medium": ["Inter_500Medium"],
        "inter-semibold": ["Inter_600SemiBold"],
        "inter-bold": ["Inter_700Bold"],
      },
    },
  },
  plugins: [],
};
