"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ChevronDown, Gavel, Sparkles, Trophy, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { EnsembleMeta } from "@/lib/api/response";
import type { JudgeVerdict, StartupGenerationBatch } from "@/lib/ai/ensemble";
import { MODEL_LABELS } from "@/lib/ai/models";
import type { StartupGenerationOutput } from "@/lib/ai/schemas";
import { cn } from "@/lib/utils";

export type ComparisonPickResult = {
  startup: StartupGenerationOutput;
  ensembleMeta: EnsembleMeta;
};

type StartupComparisonViewProps = {
  batch: StartupGenerationBatch<StartupGenerationOutput>;
  inputSummary: string;
  onPick: (result: ComparisonPickResult) => void;
  onCancel?: () => void;
};

function modelLabel(modelId: string): string {
  return MODEL_LABELS[modelId as keyof typeof MODEL_LABELS] ?? modelId.split("/").pop() ?? modelId;
}

type OptionCardProps = {
  optionId: string;
  modelId: string;
  startup: StartupGenerationOutput;
  isWinner: boolean;
  isLoser: boolean;
  judging: boolean;
  onManualPick: () => void;
};

function OptionCard({ optionId, modelId, startup, isWinner, isLoser, judging, onManualPick }: OptionCardProps): React.JSX.Element {
  return (
    <motion.div
      layout
      animate={{
        opacity: isLoser ? 0.4 : 1,
        scale: isWinner ? 1.015 : isLoser ? 0.985 : 1,
      }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "relative flex flex-col rounded-2xl border p-5 transition-shadow duration-500",
        isWinner ? "border-primary/70 bg-white/[0.06] shadow-[0_0_32px_rgba(99,102,241,0.28)]" : "border-white/12 bg-white/[0.035]"
      )}
    >
      <AnimatePresence>
        {isWinner && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute -top-3.5 left-1/2 -translate-x-1/2"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/50 bg-primary/20 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-widest text-primary">
              <Trophy className="size-3" />
              AI&apos;s Pick
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-white/40">Option {optionId}</p>
          <p className="mt-0.5 text-[0.72rem] font-medium text-white/65">{modelLabel(modelId)}</p>
        </div>
        <span
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-full border text-sm font-bold",
            isWinner ? "border-primary/60 bg-primary/20 text-primary" : "border-white/15 bg-white/[0.06] text-white/50"
          )}
        >
          {optionId}
        </span>
      </div>

      <h3 className="mb-4 text-lg font-semibold leading-tight text-white">{startup.startupName}</h3>
      <p className="mb-4 text-[0.78rem] italic leading-relaxed text-white/55">{startup.oneLiner}</p>

      <div className="flex-1 space-y-2.5">
        <InfoRow label="Problem" value={startup.problem} />
        <InfoRow label="Solution" value={startup.solution} />
        <InfoRow label="Business Model" value={startup.businessModel} />
        {startup.mvpFeatures.length > 0 && (
          <div className="rounded-lg border border-white/08 bg-white/[0.025] px-3.5 py-2.5">
            <p className="mb-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-white/40">MVP Features</p>
            <ul className="space-y-1">
              {startup.mvpFeatures.slice(0, 3).map((feature, index) => (
                <li key={index} className="flex items-start gap-1.5 text-[0.75rem] text-white/70">
                  <Check className="mt-0.5 size-3 shrink-0 text-primary/60" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onManualPick}
        disabled={judging || isWinner}
        className={cn(
          "mt-5 w-full rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-200",
          isWinner
            ? "border-primary/50 bg-primary/15 text-primary"
            : "border-white/15 bg-white/[0.04] text-white/65 hover:border-primary/40 hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
        )}
      >
        {isWinner ? "Selected" : `Pick Option ${optionId} Manually`}
      </button>
    </motion.div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <div className="rounded-lg border border-white/08 bg-white/[0.025] px-3.5 py-2.5">
      <p className="mb-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-white/40">{label}</p>
      <p className="text-[0.78rem] leading-relaxed text-white/80">{value}</p>
    </div>
  );
}

function ManualReviewAdvice(): React.JSX.Element {
  return (
    <div className="w-full rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-3.5">
      <p className="text-[0.72rem] font-semibold uppercase tracking-wider text-amber-200/80">Manual Review Advice</p>
      <p className="mt-1 text-[0.76rem] leading-relaxed text-amber-100/80">
        Compare all 3 options using this quick framework: demand urgency (35%), distribution reach (25%), monetization clarity (25%), and execution
        speed to first paid pilot (15%). Choose the option with strongest near-term customer validation potential.
      </p>
    </div>
  );
}

type VerdictPanelProps = {
  verdict: JudgeVerdict;
  winnerModel: string;
  onProceed: () => void;
};

function VerdictPanel({ verdict, winnerModel, onProceed }: VerdictPanelProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(true);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl border border-primary/30 bg-primary/[0.08] p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full border border-primary/40 bg-primary/20">
            <Gavel className="size-4 text-primary" />
          </div>
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-widest text-primary/70">{modelLabel(verdict.judgeModel)} Verdict</p>
            <p className="text-sm font-semibold text-white">
              Option {verdict.winnerId} wins &mdash; <span className="text-primary">{modelLabel(winnerModel)}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-0.5 text-white/40 transition-colors hover:text-white/70"
          aria-label="Toggle reasoning"
        >
          <ChevronDown className={cn("size-4 transition-transform duration-200", expanded ? "rotate-180" : "")} />
        </button>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-3 overflow-hidden border-t border-primary/20 pt-3"
          >
            <p className="text-[0.8rem] leading-relaxed text-white/65">{verdict.reason}</p>
            <p className="mt-2 rounded-lg border border-primary/20 bg-primary/[0.08] px-3 py-2 text-[0.76rem] leading-relaxed text-white/75">
              {verdict.advice}
            </p>

            {!!verdict.reviews?.length && (
              <div className="mt-3 grid gap-2.5 md:grid-cols-3">
                {verdict.reviews.map((review) => (
                  <div key={review.optionId} className="rounded-lg border border-white/12 bg-white/[0.03] px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-white/50">Option {review.optionId}</p>
                      <p className="text-[0.72rem] font-semibold text-primary">{review.score}/100</p>
                    </div>
                    <p className="mt-1 text-[0.74rem] leading-relaxed text-white/75">Strength: {review.strength}</p>
                    <p className="mt-1 text-[0.74rem] leading-relaxed text-white/55">Risk: {review.risk}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4">
        <Button type="button" variant="luxe" size="sm" className="w-full" onClick={onProceed}>
          <Sparkles className="mr-1.5 size-3.5" />
          Proceed with Option {verdict.winnerId}
        </Button>
      </div>
    </motion.div>
  );
}

export function StartupComparisonView({ batch, inputSummary, onPick, onCancel }: StartupComparisonViewProps): React.JSX.Element {
  const [judging, setJudging] = useState(false);
  const [judgeError, setJudgeError] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<JudgeVerdict | null>(null);

  const comparedModels = useMemo(() => batch.options.map((o) => o.model), [batch.options]);

  const buildMeta = (winnerId: string, winnerModel: string, reason: string, source: "ai" | "manual"): EnsembleMeta => ({
    winnerId,
    winnerModel,
    judgeReason: reason,
    comparedModels,
    judgeModel: batch.judgeModel,
    source,
  });

  const pickOption = (winnerId: string, source: "ai" | "manual", reason: string): void => {
    const winner = batch.options.find((o) => o.optionId === winnerId);
    if (!winner) return;
    onPick({ startup: winner.data, ensembleMeta: buildMeta(winner.optionId, winner.model, reason, source) });
  };

  const handleManualPick = (winnerId: string): void => {
    const winner = batch.options.find((o) => o.optionId === winnerId);
    if (!winner) return;
    pickOption(winnerId, "manual", `Manually selected Option ${winnerId} (${modelLabel(winner.model)}).`);
  };

  const handleAiJudge = async (): Promise<void> => {
    if (batch.options.length === 1) {
      handleManualPick(batch.options[0].optionId);
      return;
    }

    setJudging(true);
    setJudgeError(null);

    try {
      const response = await fetch("/api/ai/startup-judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ options: batch.options, judgeModel: batch.judgeModel, inputSummary }),
      });

      type JudgeApiResponse =
        | { success: true; data: JudgeVerdict }
        | { success: false; error: { code: string; message: string; details?: string } };

      const payload = (await response.json()) as JudgeApiResponse;

      if (!response.ok || !payload.success) {
        if (!payload.success && payload.error.code === "INCONCLUSIVE_JUDGMENT") {
          setJudgeError("Judge review was inconclusive. Use the manual framework below to choose the strongest option.");
        } else {
          setJudgeError(payload.success ? "Judge failed." : payload.error.message);
        }
        return;
      }

      setVerdict(payload.data);
    } catch (error) {
      setJudgeError(error instanceof Error ? error.message : "Network error. Please try again.");
    } finally {
      setJudging(false);
    }
  };

  const winnerModel = verdict
    ? (batch.options.find((o) => o.optionId === verdict.winnerId)?.model ?? batch.options[0]?.model ?? "unknown")
    : "unknown";

  const columnsClass =
    batch.options.length === 1 ? "lg:grid-cols-1" : batch.options.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-title-sm font-semibold text-white">Compare AI-Generated Startups</h2>
          <p className="mt-1 text-[0.8rem] text-white/50">
            {batch.options.length === 1
              ? `${modelLabel(batch.options[0].model)} generated this startup.`
              : `${batch.options.length} models generated options — compare manually or let ${modelLabel(batch.judgeModel)} judge.`}
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-0.5 rounded-lg p-1.5 text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/70"
            aria-label="Go back"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className={cn("grid gap-4", columnsClass)}>
        {batch.options.map((option) => (
          <OptionCard
            key={option.optionId}
            optionId={option.optionId}
            modelId={option.model}
            startup={option.data}
            judging={judging}
            isWinner={Boolean(verdict && verdict.winnerId === option.optionId)}
            isLoser={Boolean(verdict && verdict.winnerId !== option.optionId)}
            onManualPick={() => handleManualPick(option.optionId)}
          />
        ))}
      </div>

      <AnimatePresence>
        {verdict && (
          <VerdictPanel
            verdict={verdict}
            winnerModel={winnerModel}
            onProceed={() => pickOption(verdict.winnerId, "ai", verdict.reason)}
          />
        )}
      </AnimatePresence>

      {!verdict && batch.options.length > 1 && (
        <motion.div layout className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-center text-[0.8rem] text-white/50">
            Let <span className="font-semibold text-white/80">{modelLabel(batch.judgeModel)}</span> analyze all {batch.options.length} options and pick the strongest startup.
          </p>

          {judgeError && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-2xl rounded-xl border border-red-300/20 bg-red-300/[0.08] px-3.5 py-2.5">
              <p className="flex items-center gap-1.5 text-[0.75rem] text-red-200">
                <AlertTriangle className="size-3.5" />
                {judgeError}
              </p>
            </motion.div>
          )}

          <ManualReviewAdvice />

          <Button type="button" variant="luxe" size="xl" className="w-full max-w-sm" onClick={() => { void handleAiJudge(); }} disabled={judging}>
            {judging ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="mr-2 size-4 rounded-full border-2 border-white/30 border-t-white"
                />
                Judging {batch.options.length} options...
              </>
            ) : (
              <>
                <Gavel className="mr-2 size-4" />
                Let AI Compare &amp; Pick Best
              </>
            )}
          </Button>

          <p className="text-[0.7rem] text-white/30">Or pick manually using the buttons on each card.</p>
        </motion.div>
      )}
    </motion.div>
  );
}
