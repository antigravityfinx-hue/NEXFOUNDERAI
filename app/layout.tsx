import type { Metadata } from "next";

import { ThemeProvider } from "@/components/providers/theme-provider";
import { fontDisplay, fontSans } from "@/lib/fonts";

import "./globals.css";

export const metadata: Metadata = {
  title: "NexFounder",
  description: "AI-powered startup idea generator and execution planner.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fontSans.variable} ${fontDisplay.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="dark" themes={["dark", "light"]} enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
