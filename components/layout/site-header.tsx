import Link from "next/link";

import { Container } from "@/components/layout/container";

function NexFounderLogo(): React.JSX.Element {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* Outer hexagon */}
      <path
        d="M16 2L28.7 9.5V24.5L16 32L3.3 24.5V9.5L16 2Z"
        fill="url(#hex-grad)"
        opacity="0.15"
      />
      <path
        d="M16 2L28.7 9.5V24.5L16 32L3.3 24.5V9.5L16 2Z"
        stroke="url(#stroke-grad)"
        strokeWidth="1.2"
        fill="none"
      />
      {/* Inner N letterform */}
      <path
        d="M10 22V10L16 19V10M22 10V22"
        stroke="url(#n-grad)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Top-right spark dot */}
      <circle cx="24" cy="8" r="2" fill="#818cf8" opacity="0.9" />
      <circle cx="24" cy="8" r="3.5" fill="#818cf8" opacity="0.2" />
      <defs>
        <linearGradient id="hex-grad" x1="3" y1="2" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="stroke-grad" x1="3" y1="2" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="n-grad" x1="10" y1="10" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e0e7ff" />
          <stop offset="1" stopColor="#7dd3fc" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function SiteHeader(): React.JSX.Element {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <Container className="flex h-16 items-center justify-between">
        {/* Left: Logo + Home */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <NexFounderLogo />
            <span className="font-display text-[0.95rem] font-bold uppercase tracking-[0.18em] text-white transition-opacity group-hover:opacity-80">
              NexFounder
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-lg px-4 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            Home
          </Link>
        </div>

        {/* Right: Dashboard */}
        <Link
          href="/dashboard"
          className="rounded-lg px-4 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          Dashboard
        </Link>
      </Container>
    </header>
  );
}
