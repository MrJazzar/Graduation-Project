import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0F294A",
        medical: "#0284C7",
        cyan: "#0D9488",
        canvas: "#F8FAFC",
        ink: "#0B1C30",
      },
    },
  },
  plugins: [],
} satisfies Config;
