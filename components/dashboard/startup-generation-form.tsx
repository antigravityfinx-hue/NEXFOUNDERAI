"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Settings2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiResponse } from "@/lib/api/response";
import type { StartupGenerationBatch } from "@/lib/ai/ensemble";
import {
  AVAILABLE_MODELS,
  GENERATION_MODES,
  MODEL_LABELS,
  type AvailableModelId,
  type GenerationMode,
} from "@/lib/ai/models";
import type { StartupGenerationOutput } from "@/lib/ai/schemas";
import { cn } from "@/lib/utils";

const experienceLevels = ["Beginner", "Intermediate", "Advanced"] as const;

const budgetTiers = [
  { label: "Bootstrap", sublabel: "< $3K", value: 1500 },
  { label: "Seed", sublabel: "$3K-10K", value: 6500 },
  { label: "Funded", sublabel: "$10K-50K", value: 25000 },
  { label: "Scale", sublabel: "$50K+", value: 75000 },
] as const;

const modeDescriptions: Record<GenerationMode, string> = {
  single: "One generator model (fastest)",
  dual: "Compare 2 models side-by-side",
  multi: "Compare 3 models (best quality)",
};

const CHIPS = {
  interests:       ["AI/ML", "Fintech", "Climate", "Health", "Edtech", "E-commerce", "Productivity", "Developer tools", "Cybersecurity", "Gaming", "Real estate"],
  skills:          ["React", "Python", "ML/AI", "Node.js", "Design", "Marketing", "Sales", "Product mgmt", "No-code", "Data science", "Mobile dev", "DevOps"],
  audience:        ["Early-stage founders", "SMBs", "Enterprise teams", "Gen Z consumers", "Developers", "Creators", "Remote workers", "Students", "Healthcare professionals"],
  geography:       ["Global", "United States", "Europe", "Southeast Asia", "Latin America", "Middle East & Africa", "India", "APAC"],
  revenueModel:    ["SaaS subscription", "Marketplace commission", "Freemium", "One-time purchase", "Usage-based", "Enterprise license", "Ad-supported"],
  techPreference:  ["No-code / Low-code", "React + Node.js", "Mobile-first", "Python / ML stack", "Open source", "Browser extension", "API-first"],
  competitors:     ["Notion", "Linear", "Slack", "Stripe", "Figma", "Airtable", "Zapier", "HubSpot", "Shopify", "GitHub"],
  unfairAdvantage: ["Domain expertise", "Existing community", "Proprietary data", "Ex-FAANG team", "First-mover", "Patent / IP", "Strong network", "Low cost structure"],
} as const;

const modelIdSchema = z.enum(AVAILABLE_MODELS);

const startupSchema = z
  .object({
    // ── Core profile ──
    ideaDescription: z.string().max(600, "Keep it under 600 characters.").optional(),
    interests: z.string().min(3, "Tell us at least one interest."),
    skills: z.string().min(3, "Add your key skills."),
    audience: z.string().min(3, "Define your target audience."),
    budget: z.number().positive("Select a budget tier."),
    experienceLevel: z.enum(experienceLevels, {
      message: "Select an experience level.",
    }),
    // ── Optional context ──
    geography: z.string().max(100).optional(),
    revenueModel: z.string().max(120).optional(),
    techPreference: z.string().max(120).optional(),
    competitors: z.string().max(200).optional(),
    unfairAdvantage: z.string().max(200).optional(),
    // ── AI config ──
    generationMode: z.enum(GENERATION_MODES),
    singleModel: modelIdSchema,
    dualModelA: modelIdSchema,
    dualModelB: modelIdSchema,
    multiModelA: modelIdSchema,
    multiModelB: modelIdSchema,
    multiModelC: modelIdSchema,
    judgeModel: modelIdSchema,
  })
  .superRefine((values, ctx) => {
    if (values.generationMode === "dual" && values.dualModelA === values.dualModelB) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dualModelB"],
        message: "Pick two different models for dual mode.",
      });
    }

    if (values.generationMode === "multi") {
      const models = [values.multiModelA, values.multiModelB, values.multiModelC];
      if (new Set(models).size !== models.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["multiModelC"],
          message: "All three multi-mode models must be different.",
        });
      }
    }
  });

type StartupFormValues = z.infer<typeof startupSchema>;

export type StartupProfileInput = {
  ideaDescription?: string;
  interests: string;
  skills: string;
  audience: string;
  budget: number;
  experienceLevel: (typeof experienceLevels)[number];
  geography?: string;
  revenueModel?: string;
  techPreference?: string;
  competitors?: string;
  unfairAdvantage?: string;
};

type StartupGenerationFormProps = {
  className?: string;
  onBatchGenerated?: (batch: StartupGenerationBatch<StartupGenerationOutput>, input: StartupProfileInput) => void | Promise<void>;
  onGeneratingChange?: (isGenerating: boolean) => void;
  onClear?: () => void;
};

function modelLabel(model: AvailableModelId): string {
  return MODEL_LABELS[model] ?? model;
}

function buildGeneratorModels(values: StartupFormValues): AvailableModelId[] {
  if (values.generationMode === "single") {
    return [values.singleModel];
  }
  if (values.generationMode === "dual") {
    return [values.dualModelA, values.dualModelB];
  }
  return [values.multiModelA, values.multiModelB, values.multiModelC];
}

export function StartupGenerationForm({ className, onBatchGenerated, onGeneratingChange, onClear }: StartupGenerationFormProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    clearErrors,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<StartupFormValues>({
    resolver: zodResolver(startupSchema),
    defaultValues: {
      ideaDescription: "",
      interests: "",
      skills: "",
      audience: "",
      budget: undefined,
      experienceLevel: undefined,
      geography: "",
      revenueModel: "",
      techPreference: "",
      competitors: "",
      unfairAdvantage: "",
      generationMode: "dual",
      singleModel: "google/gemini-2.0-flash-001",
      dualModelA: "google/gemini-2.0-flash-001",
      dualModelB: "anthropic/claude-3-5-haiku",
      multiModelA: "google/gemini-2.0-flash-001",
      multiModelB: "anthropic/claude-3-5-haiku",
      multiModelC: "openai/gpt-4o-mini",
      judgeModel: "openai/gpt-4o-mini",
    },
  });

  const generationMode = watch("generationMode");
  const judgeModel = watch("judgeModel");
  const ideaDescription = watch("ideaDescription");
  const interestsVal = watch("interests");
  const skillsVal = watch("skills");
  const audienceVal = watch("audience");
  const geographyVal = watch("geography") ?? "";
  const revenueModelVal = watch("revenueModel") ?? "";
  const techPreferenceVal = watch("techPreference") ?? "";
  const competitorsVal = watch("competitors") ?? "";
  const unfairAdvantageVal = watch("unfairAdvantage") ?? "";
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [optionalOpen, setOptionalOpen] = useState(false);

  /** Toggle a chip in a comma-separated field */
  const appendChip = (name: "interests" | "skills" | "competitors", chip: string, current: string): void => {
    const parts = current.split(",").map((s) => s.trim()).filter(Boolean);
    const next = parts.includes(chip)
      ? parts.filter((s) => s !== chip)
      : [...parts, chip];
    setValue(name, next.join(", "), { shouldValidate: true });
  };

  /** Toggle a chip as the sole value of a field */
  const setChip = (name: "audience" | "geography" | "revenueModel" | "techPreference" | "unfairAdvantage", chip: string, current: string): void => {
    setValue(name, current.trim() === chip ? "" : chip, { shouldValidate: true });
  };

  useEffect(() => {
    onGeneratingChange?.(isSubmitting);
  }, [isSubmitting, onGeneratingChange]);

  const onSubmit = async (values: StartupFormValues): Promise<void> => {
    clearErrors("root");

    const profile: StartupProfileInput = {
      ideaDescription: values.ideaDescription || undefined,
      interests: values.interests,
      skills: values.skills,
      audience: values.audience,
      budget: values.budget,
      experienceLevel: values.experienceLevel,
      geography: values.geography || undefined,
      revenueModel: values.revenueModel || undefined,
      techPreference: values.techPreference || undefined,
      competitors: values.competitors || undefined,
      unfairAdvantage: values.unfairAdvantage || undefined,
    };

    const payloadBody = {
      ...profile,
      generationMode: values.generationMode,
      generatorModels: buildGeneratorModels(values),
      judgeModel: values.judgeModel,
    };

    const response = await fetch("/api/ai/startup-generation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadBody),
    });

    const payload = (await response.json()) as ApiResponse<StartupGenerationBatch<StartupGenerationOutput>>;

    if (!response.ok || !payload.success) {
      setError("root.serverError", {
        type: "server",
        message: payload.success
          ? "Unable to generate startup idea."
          : payload.error.details
            ? `${payload.error.message} ${payload.error.details}`
            : payload.error.message,
      });
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 300));
    await onBatchGenerated?.(payload.data, profile);
  };

  const onClearForm = (): void => {
    reset({
      ideaDescription: "",
      interests: "",
      skills: "",
      audience: "",
      budget: undefined,
      experienceLevel: undefined,
      geography: "",
      revenueModel: "",
      techPreference: "",
      competitors: "",
      unfairAdvantage: "",
      generationMode: "dual",
      singleModel: "google/gemini-2.0-flash-001",
      dualModelA: "google/gemini-2.0-flash-001",
      dualModelB: "anthropic/claude-3-5-haiku",
      multiModelA: "google/gemini-2.0-flash-001",
      multiModelB: "anthropic/claude-3-5-haiku",
      multiModelC: "openai/gpt-4o-mini",
      judgeModel: "openai/gpt-4o-mini",
    });
    clearErrors();
    onClear?.();
  };

  return (
    <Card variant="glass" interactive className={cn("glass-shine", className)}>
      <CardHeader>
        <CardTitle>Startup Generator</CardTitle>
        <CardDescription>Pick your AI strategy (single, dual, or multi) and generate ideas tailored to your profile.</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 px-space-lg pb-space-lg">
        {/* ── Collapsible AI Settings ── */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] overflow-hidden">
          <button
            type="button"
            onClick={() => setAiSettingsOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <div className="flex items-center gap-2.5">
              <Settings2 className="size-3.5 text-primary/70" />
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/65">AI Settings</span>
              {!aiSettingsOpen && (
                <span className="text-[0.68rem] text-white/35 font-medium">
                  {generationMode.charAt(0).toUpperCase() + generationMode.slice(1)}
                  {" · "}
                  {modelLabel(judgeModel)} judging
                </span>
              )}
            </div>
            <ChevronDown
              className={cn(
                "size-4 text-white/35 transition-transform duration-300",
                aiSettingsOpen ? "rotate-180" : ""
              )}
            />
          </button>

          <AnimatePresence initial={false}>
            {aiSettingsOpen && (
              <motion.div
                key="ai-settings-body"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="space-y-4 border-t border-white/08 px-4 pb-4 pt-4">
                  <div className="space-y-2">
                    <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">Generation Strategy</p>
                    <Controller
                      name="generationMode"
                      control={control}
                      render={({ field }) => (
                        <div className="grid grid-cols-3 gap-2">
                          {GENERATION_MODES.map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => field.onChange(mode)}
                              className={cn(
                                "rounded-xl border px-3 py-3 text-left transition-all duration-200",
                                field.value === mode
                                  ? "border-primary/70 bg-primary/15 text-white ring-2 ring-primary/30"
                                  : "border-white/12 bg-white/[0.04] text-white/60 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                              )}
                            >
                              <p className="text-[0.76rem] font-semibold uppercase">{mode}</p>
                              <p className="mt-1 text-[0.65rem] text-white/55">{modeDescriptions[mode]}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    />
                  </div>

                  <ModelSelectors generationMode={generationMode} register={register} errors={errors} />

                  <div className="space-y-1.5">
                    <label className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">Judge Model</label>
                    <select
                      className={cn(
                        "w-full rounded-xl border bg-white/[0.07] px-4 py-3 text-sm text-white outline-none transition-all duration-200",
                        "focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20",
                        errors.judgeModel ? "border-red-400/60" : "border-white/15 hover:border-white/25"
                      )}
                      {...register("judgeModel")}
                    >
                      {AVAILABLE_MODELS.map((model) => (
                        <option key={model} value={model} className="bg-[#10131f] text-white">
                          {modelLabel(model)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Optional Details collapsible ── */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] overflow-hidden">
          <button
            type="button"
            onClick={() => setOptionalOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/65">Optional Details</span>
              <span className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[0.62rem] font-medium text-white/35">boosts quality</span>
            </div>
            <ChevronDown
              className={cn(
                "size-4 text-white/35 transition-transform duration-300",
                optionalOpen ? "rotate-180" : ""
              )}
            />
          </button>

          <AnimatePresence initial={false}>
            {optionalOpen && (
              <motion.div
                key="optional-body"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="grid gap-3 border-t border-white/08 px-4 pb-4 pt-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="geography" className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">
                      Target Geography
                    </label>
                    <input
                      id="geography"
                      placeholder="e.g. US, Europe, Southeast Asia, Global"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200 hover:border-white/25 focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20"
                      {...register("geography")}
                    />
                    <QuickChips suggestions={CHIPS.geography} currentValue={geographyVal} mode="set" onPick={(chip) => setChip("geography", chip, geographyVal)} />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="revenueModel" className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">
                      Revenue Model Preference
                    </label>
                    <input
                      id="revenueModel"
                      placeholder="e.g. SaaS subscription, marketplace, one-time"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200 hover:border-white/25 focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20"
                      {...register("revenueModel")}
                    />
                    <QuickChips suggestions={CHIPS.revenueModel} currentValue={revenueModelVal} mode="set" onPick={(chip) => setChip("revenueModel", chip, revenueModelVal)} />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="techPreference" className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">
                      Tech Preference
                    </label>
                    <input
                      id="techPreference"
                      placeholder="e.g. No-code, React + Node, mobile-first"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200 hover:border-white/25 focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20"
                      {...register("techPreference")}
                    />
                    <QuickChips suggestions={CHIPS.techPreference} currentValue={techPreferenceVal} mode="set" onPick={(chip) => setChip("techPreference", chip, techPreferenceVal)} />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="competitors" className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">
                      Known Competitors / Alternatives
                    </label>
                    <input
                      id="competitors"
                      placeholder="e.g. Notion, Linear, Typeform"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200 hover:border-white/25 focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20"
                      {...register("competitors")}
                    />
                    <QuickChips suggestions={CHIPS.competitors} currentValue={competitorsVal} mode="append" onPick={(chip) => appendChip("competitors", chip, competitorsVal)} />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label htmlFor="unfairAdvantage" className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">
                      Unfair Advantage / USP
                    </label>
                    <input
                      id="unfairAdvantage"
                      placeholder="e.g. Existing community of 10k devs, patent pending algo, ex-Google team"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200 hover:border-white/25 focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20"
                      {...register("unfairAdvantage")}
                    />
                    <QuickChips suggestions={CHIPS.unfairAdvantage} currentValue={unfairAdvantageVal} mode="set" onPick={(chip) => setChip("unfairAdvantage", chip, unfairAdvantageVal)} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="interests" className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">
              Interests
            </label>
            <input
              id="interests"
              placeholder="e.g. fintech, AI, climate..."
              className={cn(
                "w-full rounded-xl border bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200",
                "focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20",
                errors.interests ? "border-red-400/60" : "border-white/15 hover:border-white/25"
              )}
              {...register("interests")}
            />
            {errors.interests && <p className="text-[0.75rem] text-red-300">{errors.interests.message}</p>}
            <QuickChips suggestions={CHIPS.interests} currentValue={interestsVal ?? ""} mode="append" onPick={(chip) => appendChip("interests", chip, interestsVal ?? "")} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="skills" className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">
              Skills
            </label>
            <input
              id="skills"
              placeholder="e.g. React, ML, marketing..."
              className={cn(
                "w-full rounded-xl border bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200",
                "focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20",
                errors.skills ? "border-red-400/60" : "border-white/15 hover:border-white/25"
              )}
              {...register("skills")}
            />
            {errors.skills && <p className="text-[0.75rem] text-red-300">{errors.skills.message}</p>}
            <QuickChips suggestions={CHIPS.skills} currentValue={skillsVal ?? ""} mode="append" onPick={(chip) => appendChip("skills", chip, skillsVal ?? "")} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="audience" className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">
            Target Audience
          </label>
          <input
            id="audience"
            placeholder="e.g. early-stage founders, SMBs, Gen Z consumers..."
            className={cn(
              "w-full rounded-xl border bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200",
              "focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20",
              errors.audience ? "border-red-400/60" : "border-white/15 hover:border-white/25"
            )}
            {...register("audience")}
          />
          {errors.audience && <p className="text-[0.75rem] text-red-300">{errors.audience.message}</p>}
          <QuickChips suggestions={CHIPS.audience} currentValue={audienceVal ?? ""} mode="set" onPick={(chip) => setChip("audience", chip, audienceVal ?? "")} />
        </div>

        <div className="space-y-2">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">Budget</p>
          <Controller
            name="budget"
            control={control}
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {budgetTiers.map((tier) => (
                  <button
                    key={tier.label}
                    type="button"
                    onClick={() => field.onChange(tier.value)}
                    className={cn(
                      "flex flex-col items-center rounded-xl border px-3 py-3 text-center transition-all duration-200",
                      field.value === tier.value
                        ? "border-primary/70 bg-primary/15 text-white ring-2 ring-primary/30"
                        : "border-white/12 bg-white/[0.04] text-white/60 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                    )}
                  >
                    <span className="text-sm font-semibold">{tier.label}</span>
                    <span className="mt-0.5 text-[0.7rem] opacity-70">{tier.sublabel}</span>
                  </button>
                ))}
              </div>
            )}
          />
          {errors.budget && <p className="text-[0.75rem] text-red-300">{errors.budget.message}</p>}
        </div>

        <div className="space-y-2">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">Experience Level</p>
          <Controller
            name="experienceLevel"
            control={control}
            render={({ field }) => (
              <div className="flex gap-2">
                {experienceLevels.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => field.onChange(level)}
                    className={cn(
                      "flex-1 rounded-xl border px-4 py-3 text-sm font-medium transition-all duration-200",
                      field.value === level
                        ? "border-primary/70 bg-primary/15 text-white ring-2 ring-primary/30"
                        : "border-white/12 bg-white/[0.04] text-white/60 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            )}
          />
          {errors.experienceLevel && <p className="text-[0.75rem] text-red-300">{errors.experienceLevel.message}</p>}
        </div>

        {/* ── Idea Description ── */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="ideaDescription" className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">
              Describe your idea <span className="normal-case tracking-normal text-white/30 font-normal">(optional)</span>
            </label>
            <span className={cn("text-[0.65rem] tabular-nums transition-colors", (ideaDescription?.length ?? 0) > 540 ? "text-amber-400" : "text-white/25")}>
              {ideaDescription?.length ?? 0}/600
            </span>
          </div>
          <textarea
            id="ideaDescription"
            rows={3}
            placeholder="e.g. An app that helps indie makers validate SaaS ideas before building. Think micro-surveys + AI scoring..."
            className={cn(
              "w-full resize-none rounded-xl border bg-white/[0.07] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-all duration-200",
              "focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20",
              errors.ideaDescription ? "border-red-400/60" : "border-white/15 hover:border-white/25"
            )}
            {...register("ideaDescription")}
          />
          {errors.ideaDescription && <p className="text-[0.75rem] text-red-300">{errors.ideaDescription.message}</p>}
        </div>

        <div className="grid gap-3 pt-1 md:grid-cols-[1fr_auto]">
          <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.985 }}>
            <Button type="submit" variant="luxe" size="xl" className="h-14 w-full text-base shadow-float" disabled={isSubmitting}>
              <Sparkles className="mr-2 size-4" />
              {isSubmitting ? "Generating..." : "Generate Startup"}
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.985 }}>
            <Button type="button" variant="outline" size="xl" className="h-14 w-full px-8 text-base" onClick={onClearForm} disabled={isSubmitting}>
              Clear
            </Button>
          </motion.div>
        </div>

        <AnimateMessage
          hasErrors={Object.keys(errors).length > 0}
          isSubmitSuccessful={isSubmitSuccessful}
          serverError={errors.root?.serverError?.message}
        />
      </form>
    </Card>
  );
}

// ── Quick suggestion chips ──
type QuickChipsProps = {
  suggestions: readonly string[];
  currentValue: string;
  mode: "append" | "set";
  onPick: (chip: string) => void;
};

function QuickChips({ suggestions, currentValue, mode, onPick }: QuickChipsProps): React.JSX.Element {
  const activeSet =
    mode === "append"
      ? new Set(currentValue.split(",").map((s) => s.trim()).filter(Boolean))
      : new Set([currentValue.trim()].filter(Boolean));

  return (
    <div className="flex flex-wrap gap-1.5 pt-1.5">
      {suggestions.map((s) => {
        const isActive = activeSet.has(s);
        return (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-[0.67rem] font-medium transition-all duration-150",
              isActive
                ? "border-primary/55 bg-primary/15 text-primary"
                : "border-white/10 bg-white/[0.03] text-white/38 hover:border-white/22 hover:bg-white/[0.07] hover:text-white/72"
            )}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

type ModelSelectorsProps = {
  generationMode: GenerationMode;
  register: ReturnType<typeof useForm<StartupFormValues>>["register"];
  errors: ReturnType<typeof useForm<StartupFormValues>>["formState"]["errors"];
};

function ModelSelectors({ generationMode, register, errors }: ModelSelectorsProps): React.JSX.Element {
  const selectClass =
    "w-full rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-white outline-none transition-all duration-200 hover:border-white/25 focus:border-primary/70 focus:bg-white/[0.11] focus:ring-2 focus:ring-primary/20";

  const options = AVAILABLE_MODELS.map((model) => (
    <option key={model} value={model} className="bg-[#10131f] text-white">
      {modelLabel(model)}
    </option>
  ));

  return (
    <div className="space-y-2">
      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/55">Generator Models</p>

      {generationMode === "single" && (
        <div className="space-y-1.5">
          <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">Model</label>
          <select className={selectClass} {...register("singleModel")}>{options}</select>
        </div>
      )}

      {generationMode === "dual" && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">Model A</label>
            <select className={selectClass} {...register("dualModelA")}>{options}</select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">Model B</label>
            <select className={selectClass} {...register("dualModelB")}>{options}</select>
            {errors.dualModelB && <p className="text-[0.75rem] text-red-300">{errors.dualModelB.message}</p>}
          </div>
        </div>
      )}

      {generationMode === "multi" && (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">Model A</label>
            <select className={selectClass} {...register("multiModelA")}>{options}</select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">Model B</label>
            <select className={selectClass} {...register("multiModelB")}>{options}</select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-white/50">Model C</label>
            <select className={selectClass} {...register("multiModelC")}>{options}</select>
            {errors.multiModelC && <p className="text-[0.75rem] text-red-300">{errors.multiModelC.message}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

type AnimateMessageProps = {
  hasErrors: boolean;
  isSubmitSuccessful: boolean;
  serverError?: string;
};

function AnimateMessage({ hasErrors, isSubmitSuccessful, serverError }: AnimateMessageProps): React.JSX.Element {
  if (serverError) {
    return (
      <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-[0.8rem] text-red-300">
        {serverError}
      </motion.p>
    );
  }
  if (hasErrors) {
    return (
      <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-[0.8rem] text-red-300">
        Please fix the highlighted fields.
      </motion.p>
    );
  }
  if (isSubmitSuccessful) {
    return (
      <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-[0.8rem] text-emerald-300">
        Startup profile validated. Ready to generate tailored ideas.
      </motion.p>
    );
  }
  return <></>;
}
