import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.25rem",
      screens: {
        "2xl": "1280px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        surface: {
          1: "hsl(var(--surface-1))",
          2: "hsl(var(--surface-2))",
          3: "hsl(var(--surface-3))",
        },
        brand: {
          gold: "hsl(var(--brand-gold))",
          cyan: "hsl(var(--brand-cyan))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      spacing: {
        "space-2xs": "0.25rem",
        "space-xs": "0.5rem",
        "space-sm": "0.75rem",
        "space-md": "1rem",
        "space-lg": "1.5rem",
        "space-xl": "2rem",
        "space-2xl": "3rem",
        "space-3xl": "4rem",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "calc(var(--radius) + 0.4rem)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-xl": ["4.25rem", { lineHeight: "1.02", letterSpacing: "0.04em", fontWeight: "600" }],
        "display-lg": ["3.5rem", { lineHeight: "1.05", letterSpacing: "0.04em", fontWeight: "600" }],
        "display-md": ["2.75rem", { lineHeight: "1.08", letterSpacing: "0.03em", fontWeight: "600" }],
        "title-lg": ["2rem", { lineHeight: "1.15", letterSpacing: "0.03em", fontWeight: "600" }],
        "title-md": ["1.5rem", { lineHeight: "1.2", letterSpacing: "0.02em", fontWeight: "600" }],
        "title-sm": ["1.125rem", { lineHeight: "1.3", letterSpacing: "0.02em", fontWeight: "600" }],
        body: ["1rem", { lineHeight: "1.7", letterSpacing: "0.005em", fontWeight: "400" }],
        "body-sm": ["0.9rem", { lineHeight: "1.65", letterSpacing: "0.01em", fontWeight: "400" }],
        caption: ["0.75rem", { lineHeight: "1.5", letterSpacing: "0.14em", fontWeight: "500" }],
      },
      backgroundImage: {
        "luxury-radial": "radial-gradient(circle at 20% 10%, rgba(191, 157, 74, 0.16), transparent 45%), radial-gradient(circle at 80% 0%, rgba(56, 120, 160, 0.2), transparent 38%)",
        "aurora-gold": "linear-gradient(132deg, rgba(191,157,74,0.25) 0%, rgba(10,14,29,0) 48%, rgba(56,120,160,0.3) 100%)",
        "aurora-line": "linear-gradient(90deg, rgba(191,157,74,0.75) 0%, rgba(114,165,196,0.85) 100%)",
        "glass-sheen": "linear-gradient(115deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.02) 32%, rgba(255,255,255,0.12) 100%)",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(191, 157, 74, 0.12), 0 30px 80px rgba(4, 7, 16, 0.72)",
        card: "0 1px 0 0 rgba(255,255,255,0.06) inset, 0 18px 45px rgba(0,0,0,0.45)",
        float: "0 24px 60px rgba(1, 5, 16, 0.62)",
        "inner-glass": "inset 0 1px 0 rgba(255,255,255,0.1), inset 0 -1px 0 rgba(255,255,255,0.03)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        shimmer: "shimmer 8s linear infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;

export default config;
