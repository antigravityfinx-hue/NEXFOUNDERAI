"use client";

import { motion } from "framer-motion";
import { Crosshair, Megaphone, Rocket, Share2, Target } from "lucide-react";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MarketingStrategyOutput, StartupGenerationOutput } from "@/lib/ai/schemas";
import type { StartupProfileInput } from "@/components/dashboard/startup-generation-form";

type LaunchMarketingStrategyProps = {
  marketing: MarketingStrategyOutput;
  startup?: StartupGenerationOutput | null;
  profile?: StartupProfileInput | null;
};

const stagger = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
};

export function LaunchMarketingStrategy({ marketing, startup, profile }: LaunchMarketingStrategyProps): React.JSX.Element {
  const audienceSignals = [
    profile?.audience ? `Primary audience: ${profile.audience}` : null,
    startup?.problem ? `Pain point focus: ${startup.problem}` : null,
    startup?.solution ? `Value hook: ${startup.solution}` : null,
  ].filter(Boolean) as string[];

  const growthTracks = [
    {
      title: "Positioning",
      description: marketing.positioning,
      icon: Crosshair,
    },
    {
      title: "Acquisition Engine",
      description: marketing.channels[0]?.strategy ?? "Build one repeatable acquisition loop before expanding channel mix.",
      icon: Rocket,
    },
    {
      title: "Signal Metrics",
      description: marketing.kpis.slice(0, 2).join(" • ") || "Track activation, conversion, and retention signal quality.",
      icon: Target,
    },
  ];

  return (
    <div className="grid gap-space-sm">
      <motion.div {...stagger} transition={{ duration: 0.4 }}>
        <Card variant="spotlight" interactive>
          <CardHeader>
            <div className="glass-panel inline-flex h-10 w-10 items-center justify-center rounded-md">
              <Megaphone className="size-4 text-primary" />
            </div>
            <CardTitle>Launch and Marketing Strategy</CardTitle>
            <CardDescription>
              Premium GTM planning for {startup?.startupName ?? "your concept"}, tuned for fast validation and durable growth.
            </CardDescription>
          </CardHeader>

          <div className="grid gap-space-sm px-space-lg pb-space-lg lg:grid-cols-12">
            <div className="glass-panel-strong rounded-xl p-space-md lg:col-span-5">
              <p className="text-kicker">Growth strategy</p>
              <p className="mt-space-xs text-body-sm leading-7 text-white/80">{marketing.positioning}</p>
            </div>
            <div className="grid gap-space-sm lg:col-span-7 md:grid-cols-3">
              {growthTracks.map((track, index) => (
                <motion.div
                  key={track.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.35, delay: index * 0.08 }}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-space-sm"
                >
                  <div className="mb-space-xs inline-flex h-9 w-9 items-center justify-center rounded-md bg-white/[0.06]">
                    <track.icon className="size-4 text-primary" />
                  </div>
                  <p className="text-kicker">{track.title}</p>
                  <p className="mt-space-2xs text-body-sm text-white/72">{track.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="grid gap-space-sm xl:grid-cols-12">
        <motion.div {...stagger} transition={{ duration: 0.4, delay: 0.06 }} className="xl:col-span-5">
          <Card variant="glass" interactive className="h-full">
            <CardHeader>
              <CardTitle>Launch Platforms</CardTitle>
              <CardDescription>Priority channels and platform-specific launch plays.</CardDescription>
            </CardHeader>
            <div className="space-y-space-xs px-space-lg pb-space-lg">
              {marketing.channels.map((channel) => (
                <div key={channel.channel} className="rounded-xl border border-white/10 bg-white/[0.03] p-space-sm">
                  <div className="flex items-start justify-between gap-space-sm">
                    <div>
                      <p className="text-body-sm font-medium uppercase tracking-[0.14em] text-white">{channel.channel}</p>
                      <p className="mt-space-2xs text-body-sm text-white/68">{channel.strategy}</p>
                    </div>
                    <span className="rounded-full border border-primary/25 bg-primary/10 px-space-sm py-1 text-[0.72rem] uppercase text-primary">
                      {channel.budgetAllocationPercent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        <motion.div {...stagger} transition={{ duration: 0.4, delay: 0.12 }} className="xl:col-span-4">
          <Card variant="elevated" interactive className="h-full">
            <CardHeader>
              <CardTitle>Audience Targeting</CardTitle>
              <CardDescription>Who to reach first and what signal to lead with.</CardDescription>
            </CardHeader>
            <div className="space-y-space-xs px-space-lg pb-space-lg">
              {audienceSignals.map((signal) => (
                <div key={signal} className="glass-panel rounded-lg px-space-sm py-space-xs text-body-sm text-white/76">
                  {signal}
                </div>
              ))}
              <div className="rounded-xl border border-dashed border-white/12 px-space-sm py-space-sm text-body-sm text-white/62">
                Lead with differentiated outcomes, then qualify segments by urgency, budget tolerance, and workflow complexity.
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div {...stagger} transition={{ duration: 0.4, delay: 0.18 }} className="xl:col-span-3">
          <Card variant="glass" interactive className="h-full">
            <CardHeader>
              <CardTitle>Social Content Ideas</CardTitle>
              <CardDescription>Fast-moving creative hooks for premium launch momentum.</CardDescription>
            </CardHeader>
            <div className="space-y-space-xs px-space-lg pb-space-lg">
              {marketing.campaignIdeas.map((idea) => (
                <div key={idea} className="rounded-xl border border-white/10 bg-white/[0.04] p-space-sm">
                  <div className="mb-space-2xs flex items-center gap-space-2xs text-primary">
                    <Share2 className="size-3.5" />
                    <span className="text-[0.72rem] uppercase tracking-[0.14em]">Content angle</span>
                  </div>
                  <p className="text-body-sm text-white/76">{idea}</p>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}