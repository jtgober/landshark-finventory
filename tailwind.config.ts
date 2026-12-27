import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

// Club colors, sampled from public/logo-nav.png. Red is for actions and "you did this"; blue is for selection,
// links and data. Bronze, silver and gold belong to trophies only (src/components/BadgeArt.tsx).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Cool grays sit better next to the shark blue than Tailwind's neutral gray.
        gray: colors.slate,
        brand: {
          50: "#FDEEF0",
          100: "#FAD5DA",
          200: "#F2A8B1",
          600: "#C8182B",
          700: "#A31222",
          800: "#7E0E1A",
          900: "#5C0A13",
        },
        shark: {
          50: "#EEF2FB",
          100: "#DCE4F6",
          200: "#B8C8EC",
          300: "#93ABE0",
          600: "#1E47A3",
          700: "#183A88",
          800: "#122C68",
          900: "#0D1F4A",
        },
        // Strava's orange, darkened enough for white text to pass contrast. Only for Strava's own buttons and labels.
        strava: {
          50: "#FFF1EA",
          600: "#CC3D00",
          700: "#A83200",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "ui-sans-serif", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
