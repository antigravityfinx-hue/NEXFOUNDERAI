"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

import type { EnsembleMeta } from "@/lib/api/response";

type StartupResultCardProps = {
  startupName: string;
  problem: string;
  solution: string;
  monetization: string;
  uniqueness: string;
  ensembleMeta?: EnsembleMeta;
};

const MODEL_SHORT: Record<string, string> = {
  "google/gemini-2.0-flash-001": "Gemini Flash",
  "anthropic/claude-3-5-haiku": "Claude Haiku",
  "openai/gpt-4o-mini": "GPT-4o mini",
};

function shortName(modelId: string): string {
  return MODEL_SHORT[modelId] ?? modelId.split("/").pop() ?? modelId;
}

export function StartupResultCard({
  startupName,
  problem,
  solution,
  monetization,
  uniqueness,
  ensembleMeta,
}: StartupResultCardProps): React.JSX.Element {
  const [judgeOpen, setJudgeOpen] = useState(false);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -3 }}
      className="glass-panel-strong relative overflow-hidden rounded-xl border-white/20 p-space-sm shadow-glow"
    >
      <div className="pointer-events-none absolute inset-0 bg-glass-sheen opacity-70" />

      <div className="relative space-y-space-xs">
        <div className="flex items-start justify-between gap-space-sm">
          <div>
            <p className="text-kicker">Startup name</p>
            <h3 className="mt-space-2xs text-title-sm uppercase text-white">{startupName}</h3>
          </div>
          <motion.div
            className="h-2.5 w-2.5 rounded-full bg-primary"
            animate={{ opacity: [0.45, 1, 0.45] }}
            transition={{ duration: 1.8, repeat: Number.POSITIVE_INFINITY }}
          />
        </div>

        {ensembleMeta && (
          <div className="rounded-lg border border-primary/30 bg-primary/10">
            <button
              type="button"
              onClick={() => { setJudgeOpen((v) => !v); }}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
              aria-expanded={judgeOpen}
            >
              <span className="text-[0.68rem] font-semibold uppercase tracking-widest text-primary/80">
                {ensembleMeta.comparedModels.map(shortName).join(" vs ")}
                <span className="mx-1.5 text-white/30">→</span>
                {shortName(ensembleMeta.judgeModel)} picked{" "}
                {ensembleMeta.winnerModel ? shortName(ensembleMeta.winnerModel) : `Option ${ensembleMeta.winnerId}`}
              </span>
              <ChevronDown
                className={`size-3.5 shrink-0 text-primary/60 transition-transform duration-200 ${judgeOpen ? "rotate-180" : ""}`}
              />
            </button>
            <AnimatePresence>
              {judgeOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <p className="border-t border-primary/20 px-3 pb-2.5 pt-2 text-[0.75rem] leading-relaxed text-white/65">
                    {ensembleMeta.judgeReason}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <InfoBlock title="Problem" value={problem} />
        <InfoBlock title="Solution" value={solution} />
        <InfoBlock title="Monetization" value={monetization} />
        <InfoBlock title="Uniqueness" value={uniqueness} />
      </div>
    </motion.article>
  );
}

type InfoBlockProps = {
  title: string;
  value: string;
};

function InfoBlock({ title, value }: InfoBlockProps): React.JSX.Element {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] px-space-sm py-space-xs transition-colors duration-300 hover:bg-white/[0.06]">
      <p className="text-body-sm text-white/50">{title}</p>
      <p className="mt-space-2xs text-body-sm leading-relaxed text-white/85">{value}</p>
    </div>
  );
}
