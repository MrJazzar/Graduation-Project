import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: "#102A43",
        medical: "#246BFD",
        cyan: "#22B8CF",
      },
    },
  },
  plugins: [],
} satisfies Config;
