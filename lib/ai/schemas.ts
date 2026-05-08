import { z } from "zod";

import { AVAILABLE_MODELS, GENERATION_MODES } from "@/lib/ai/models";

export const startupGenerationSchema = z.object({
  interests: z.string().min(2),
  skills: z.string().min(2),
  audience: z.string().min(2),
  budget: z.number().positive(),
  experienceLevel: z.string().min(2),
  generationMode: z.enum(GENERATION_MODES).optional(),
  generatorModels: z.array(z.enum(AVAILABLE_MODELS)).max(3).optional(),
  judgeModel: z.enum(AVAILABLE_MODELS).optional(),
});

export const roadmapGenerationSchema = z.object({
  startupIdea: z.string().min(5),
  targetAudience: z.string().min(2),
  timelineWeeks: z.number().int().positive().max(104),
  budget: z.number().positive(),
});

export const validationScoringSchema = z.object({
  startupIdea: z.string().min(5),
  audience: z.string().min(2),
  differentiator: z.string().min(5),
});

export const marketingStrategySchema = z.object({
  startupIdea: z.string().min(5),
  audience: z.string().min(2),
  budget: z.number().positive(),
  channels: z.array(z.string().min(2)).min(1),
});

export const techStackRecommendationSchema = z.object({
  startupIdea: z.string().min(5),
  budgetTier: z.enum(["low", "medium", "high"]),
  teamExperience: z.enum(["beginner", "intermediate", "advanced"]),
  preferredCloud: z.string().min(2),
  scaleExpectation: z.enum(["small", "medium", "large"]),
});

export const executionPlanGenerationSchema = z.object({
  startupName: z.string().min(2),
  oneLiner: z.string().min(2),
  audience: z.string().min(2),
  budget: z.number().positive(),
  experienceLevel: z.string().min(2),
  mvpFeatures: z.array(z.string().min(1)).min(1),
});

export type StartupGenerationInput = z.infer<typeof startupGenerationSchema>;
export type RoadmapGenerationInput = z.infer<typeof roadmapGenerationSchema>;
export type ValidationScoringInput = z.infer<typeof validationScoringSchema>;
export type MarketingStrategyInput = z.infer<typeof marketingStrategySchema>;
export type TechStackRecommendationInput = z.infer<typeof techStackRecommendationSchema>;
export type ExecutionPlanGenerationInput = z.infer<typeof executionPlanGenerationSchema>;

export type StartupGenerationOutput = {
  startupName: string;
  oneLiner: string;
  problem: string;
  solution: string;
  businessModel: string;
  mvpFeatures: string[];
  revenuePotential: "low" | "medium" | "high";
};

export type RoadmapGenerationOutput = {
  phases: Array<{
    phase: string;
    durationWeeks: number;
    goals: string[];
    deliverables: string[];
  }>;
  keyRisks: string[];
};

export type ValidationScoringOutput = {
  overallScore: number;
  marketDemand: number;
  differentiation: number;
  feasibility: number;
  monetization: number;
  verdict: "weak" | "promising" | "strong";
  recommendations: string[];
};

export type MarketingStrategyOutput = {
  positioning: string;
  channels: Array<{
    channel: string;
    strategy: string;
    budgetAllocationPercent: number;
  }>;
  campaignIdeas: string[];
  kpis: string[];
};

export type TechStackRecommendationOutput = {
  frontend: string[];
  backend: string[];
  database: string[];
  infrastructure: string[];
  aiTools: string[];
  justification: string;
};

export type ExecutionPlanOutput = {
  phases: Array<{
    phase: string;
    objective: string;
    tasks: Array<{
      title: string;
      estimateDays: number;
      priority: "low" | "medium" | "high";
      expectedOutcome: string;
    }>;
  }>;
  successMetrics: string[];
  firstWeekFocus: string[];
  risks: string[];
};
