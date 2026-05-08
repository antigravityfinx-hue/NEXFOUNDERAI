"use client";

import { ArrowRight, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HeroSection(): React.JSX.Element {
  return (
    <section className="relative h-full w-full overflow-hidden bg-[#020819] text-white">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(67,95,160,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(67,95,160,0.14) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_32%,rgba(255,202,87,0.16),transparent_42%),linear-gradient(100deg,#010611_0%,#03102d_45%,#030b20_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(2,8,25,0.18)_0%,rgba(2,8,25,0.35)_60%,rgba(2,8,25,0.72)_100%)]" />

      <div className="relative z-10 flex h-full w-full flex-col px-8 pb-8 pt-8 md:px-16 lg:px-24 xl:px-32">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-sm font-semibold tracking-[0.03em] text-white/78">
            <Sparkles className="h-4 w-4 text-amber-300" />
            BUILDING THE WORLD&apos;S AI ECOSYSTEM
          </div>
          <div className="hidden rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[0.7rem] font-semibold tracking-[0.13em] text-white/65 lg:block">
            MISSION CONTROL FOR AI PRODUCT LAUNCHES
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-8 md:grid-cols-[1.2fr_0.8fr] md:gap-8 lg:grid-cols-[1fr_1fr] lg:gap-10">
          <div className="z-20 flex flex-col justify-center pl-2 md:pl-4 lg:pl-6">
            <h1 className="max-w-[840px] text-[clamp(2.9rem,6.4vw,7.1rem)] font-semibold leading-[0.95] tracking-[-0.02em] md:text-[clamp(2.5rem,4.4vw,4.8rem)] lg:text-[clamp(3.2rem,6.3vw,7.1rem)]">
              <span className="block">Powering Ideas.</span>
              <span className="block">Backed by AI.</span>
              <span className="block text-amber-300">Building Tomorrow.</span>
            </h1>

            <p className="mt-7 max-w-[600px] text-[clamp(1.05rem,1.3vw,1.55rem)] leading-relaxed text-white/83 md:max-w-[520px] lg:max-w-[640px]">
              NexFounder fuels the next generation of AI startups with ideas, intelligence, and infrastructure to
              scale global impact.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ variant: "luxe", size: "xl" }), "min-w-[260px] h-[3.5rem] px-12 text-lg")}
              >
                Start Building
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                href="/dashboard?view=insights"
                className={cn(buttonVariants({ variant: "glass", size: "xl" }), "min-w-[280px] h-[3.5rem] px-12 text-lg")}
              >
                Explore Ecosystem
              </Link>
            </div>
          </div>

          <div className="relative hidden min-h-[360px] overflow-visible md:block lg:min-h-[420px]">
            <div
              className="absolute -right-[14%] inset-y-0 w-[126%]"
              style={{
                WebkitMaskImage:
                  "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 18%, rgba(0,0,0,1) 100%)",
                maskImage:
                  "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 18%, rgba(0,0,0,1) 100%)",
              }}
            >
              <Image
                src="/home-right-visual-v2.png"
                alt="NexFounder ecosystem visual"
                fill
                priority
                sizes="(max-width: 768px) 0vw, 50vw"
                className="scale-[1.16] object-cover object-[60%_52%]"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-white/12 pt-5 text-white/86 sm:grid-cols-3 sm:gap-5">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span className="text-sm font-medium">AI-Powered Idea Engine</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <ShieldCheck className="h-4 w-4 text-cyan-300" />
            <span className="text-sm font-medium">Founder-First Support</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <TrendingUp className="h-4 w-4 text-amber-300" />
            <span className="text-sm font-medium">Built to Scale Global Impact</span>
          </div>
        </div>
      </div>
    </section>
  );
}
