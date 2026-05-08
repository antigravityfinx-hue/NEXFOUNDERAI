"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, CheckCircle2, Loader2, Rocket, ShieldCheck, BarChart3, Layers, GitBranch, Target } from "lucide-react";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export type AgentStep = {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  status: "idle" | "running" | "done" | "error";
};

const STEP_DEFINITIONS: Omit<AgentStep, "status">[] = [
  { id: "intake",     label: "Profile Intake",        description: "Parse interests, skills & budget.",                    icon: BrainCircuit },
  { id: "generate",  label: "Startup Generation",     description: "Synthesise tailored startup concept.",                 icon: Rocket       },
  { id: "validate",  label: "Opportunity Validation", description: "Score market demand & monetisation.",                  icon: ShieldCheck  },
  { id: "roadmap",   label: "Roadmap Planning",        description: "Phase milestones and deliverables.",                   icon: GitBranch    },
  { id: "marketing", label: "Marketing Strategy",     description: "Channels, campaigns & GTM KPIs.",                     icon: BarChart3    },
  { id: "techstack", label: "Tech Stack",             description: "Recommend scalable technologies.",                     icon: Layers       },
  { id: "execution", label: "Execution Plan",         description: "Sprint tasks, risks & success metrics.",               icon: Target       },
];

type AgentWorkflowVisualizerProps = {
  activeStepId?: string | null;
  completedStepIds?: string[];
  errorStepId?: string | null;
  onStepClick?: (stepId: string) => void;
  activeTabStepId?: string | null;
};

function resolveStatus(
  id: string,
  activeStepId?: string | null,
  completedStepIds?: string[],
  errorStepId?: string | null,
): AgentStep["status"] {
  if (id === errorStepId) return "error";
  if (completedStepIds?.includes(id)) return "done";
  if (id === activeStepId) return "running";
  return "idle";
}

export function AgentWorkflowVisualizer({
  activeStepId,
  completedStepIds = [],
  errorStepId,
  onStepClick,
  activeTabStepId,
}: AgentWorkflowVisualizerProps): React.JSX.Element {
  const steps: AgentStep[] = STEP_DEFINITIONS.map((def) => ({
    ...def,
    status: resolveStatus(def.id, activeStepId, completedStepIds, errorStepId),
  }));

  const isRunning = activeStepId !== null && activeStepId !== undefined;
  const activeIndex = steps.findIndex((s) => s.id === activeStepId);
  const doneCount = steps.filter((s) => s.status === "done").length;
  const progressPct = Math.round((doneCount / steps.length) * 100);

  // Find which step is currently active for the tooltip
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <Card variant="elevated" interactive className="col-span-full overflow-visible">
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <div>
            <CardTitle>Agent Workflow</CardTitle>
            <CardDescription>
              Live orchestration — each AI agent processes your startup context in sequence.
            </CardDescription>
          </div>
          {/* Progress badge */}
          <div className="flex shrink-0 items-center gap-2">
            {isRunning && (
              <motion.span
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-primary"
              >
                <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                Processing
              </motion.span>
            )}
            <span className="text-[0.72rem] font-semibold tabular-nums text-white/45">
              {doneCount}/{steps.length}
            </span>
          </div>
        </div>
      </CardHeader>

      <div className="px-space-lg pb-space-lg space-y-space-sm">
        {/* ── Global progress rail ── */}
        <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-indigo-500 to-primary"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
          {isRunning && (
            <motion.div
              className="absolute inset-y-0 w-16 rounded-full bg-gradient-to-r from-transparent via-white/30 to-transparent"
              animate={{ left: ["0%", "100%"] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
            />
          )}
        </div>

        {/* ── Horizontal step pipeline ── */}
        {/* Icon row — fixed height so connector lines stay perfectly centred */}
        <div className="relative flex items-center gap-0 pt-2">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isLast = index === steps.length - 1;
            const isActive = index === activeIndex;
            const isDone = step.status === "done";
            const isError = step.status === "error";
            const isHovered = hoveredIndex === index;
            const isSelectedTab = step.id === activeTabStepId;
            const isClickable = Boolean(onStepClick);

            return (
              <div
                key={step.id}
                className={`relative flex flex-1 flex-col items-center ${isClickable ? "cursor-pointer" : ""}`}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onStepClick?.(step.id)}
              >
                {/* Connector line — left half */}
                {index > 0 && (
                  <motion.div
                    className="absolute top-[18px] right-1/2 h-px w-1/2"
                    animate={{
                      background: isDone ? "rgba(99,102,241,0.55)" :
                                  isActive ? "rgba(99,102,241,0.3)" :
                                  "rgba(255,255,255,0.08)",
                    }}
                    transition={{ duration: 0.5 }}
                  />
                )}
                {/* Connector line — right half */}
                {!isLast && (
                  <motion.div
                    className="absolute top-[18px] left-1/2 h-px w-1/2"
                    animate={{
                      background: isDone ? "rgba(99,102,241,0.55)" : "rgba(255,255,255,0.08)",
                    }}
                    transition={{ duration: 0.5 }}
                  />
                )}

                {/* Icon bubble */}
                <div className="relative z-10">
                  <AnimatePresence mode="wait">
                    {isDone ? (
                      <motion.div
                        key="done"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 400, damping: 20 }}
                        className="flex size-9 items-center justify-center rounded-full border border-indigo-400/50 bg-indigo-500/20"
                      >
                        <CheckCircle2 className="size-4 text-indigo-400" />
                      </motion.div>
                    ) : isActive ? (
                      <motion.div
                        key="running"
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="flex size-9 items-center justify-center rounded-full border border-primary/50 bg-primary/15 shadow-[0_0_16px_rgba(99,102,241,0.4)]"
                      >
                        <Loader2 className="size-4 animate-spin text-primary" />
                      </motion.div>
                    ) : isError ? (
                      <motion.div
                        key="error"
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="flex size-9 items-center justify-center rounded-full border border-red-400/40 bg-red-500/15"
                      >
                        <Icon className="size-4 text-red-400" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="idle"
                        animate={{ opacity: isHovered ? 0.85 : 1 }}
                        className={`flex size-9 items-center justify-center rounded-full border transition-colors duration-200 ${
                          isSelectedTab
                            ? "border-primary/50 bg-primary/15"
                            : isHovered && isClickable
                            ? "border-white/25 bg-white/[0.08]"
                            : "border-white/10 bg-white/[0.04]"
                        }`}
                      >
                        <Icon className={`size-4 transition-colors duration-200 ${isSelectedTab ? "text-primary/70" : isHovered && isClickable ? "text-white/50" : "text-white/25"}`} />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Running pulse ring */}
                  {isActive && (
                    <motion.div
                      className="absolute inset-0 rounded-full border border-primary/40"
                      animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
                    />
                  )}
                </div>

                {/* Label — fixed min-height so varying word-count doesn't shift icons */}
                <div className="mt-2 flex min-h-[2.5rem] flex-col items-center">
                  <p
                    className={`text-center text-[0.67rem] font-semibold leading-tight transition-colors duration-300 ${
                      isDone        ? "text-indigo-300" :
                      isActive      ? "text-primary"    :
                      isError       ? "text-red-300"    :
                      isSelectedTab ? "text-primary/80" :
                      isHovered     ? "text-white/55"   :
                      "text-white/30"
                    }`}
                    style={{ maxWidth: "72px" }}
                  >
                    {step.label}
                  </p>
                  {isSelectedTab && !isDone && !isActive && (
                    <motion.div
                      layoutId="tab-underline"
                      className="mt-1 h-px w-6 rounded-full bg-primary/50"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                </div>

                {/* Tooltip — shown above the node to avoid card overflow */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: -4, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute bottom-full z-30 mb-3 w-36 rounded-lg border border-white/12 bg-[#0f1117] px-2.5 py-2 text-center shadow-xl"
                    >
                      <p className="text-[0.67rem] font-medium text-white/80">{step.label}</p>
                      <p className="mt-0.5 text-[0.62rem] leading-snug text-white/45">{step.description}</p>
                      <p className={`mt-1 text-[0.6rem] font-semibold uppercase tracking-wider ${
                        isDone   ? "text-indigo-400" :
                        isActive ? "text-primary"    :
                        isError  ? "text-red-400"    :
                        "text-white/25"
                      }`}>
                        {step.status}
                      </p>
                      {isClickable && !isActive && (
                        <p className="mt-1 text-[0.58rem] text-white/30">
                          {isDone ? "Click to view" : "Click to generate"}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* ── Active step description bar ── */}
        <AnimatePresence mode="wait">
          {isRunning && activeIndex >= 0 && (
            <motion.div
              key={activeStepId}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/[0.06] px-3 py-2"
            >
              <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-primary" />
              <p className="text-[0.75rem] text-primary/80">
                <span className="font-semibold">{steps[activeIndex]?.label}</span>
                {" — "}
                {steps[activeIndex]?.description}
              </p>
            </motion.div>
          )}
          {!isRunning && doneCount > 0 && doneCount === steps.length && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 rounded-lg border border-indigo-400/25 bg-indigo-500/[0.07] px-3 py-2"
            >
              <CheckCircle2 className="size-3.5 shrink-0 text-indigo-400" />
              <p className="text-[0.75rem] font-medium text-indigo-300">All agents complete — full insight suite ready.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}
