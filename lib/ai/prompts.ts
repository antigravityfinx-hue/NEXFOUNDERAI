import type {
  ExecutionPlanGenerationInput,
  MarketingStrategyInput,
  RoadmapGenerationInput,
  StartupGenerationInput,
  TechStackRecommendationInput,
  ValidationScoringInput,
} from "@/lib/ai/schemas";
import { createPromptBundle } from "@/lib/ai/prompt-engineering/registry";
import type { PromptBundle } from "@/lib/ai/prompt-engineering/types";


export function buildStartupPromptBundle(input: StartupGenerationInput, chainContext?: string): PromptBundle {
  return createPromptBundle("startup-generator", input, { chainContext });
}

export function buildRoadmapPromptBundle(input: RoadmapGenerationInput, chainContext?: string): PromptBundle {
  return createPromptBundle("roadmap-planner", input, { chainContext });
}

export function buildValidationPromptBundle(input: ValidationScoringInput, chainContext?: string): PromptBundle {
  return createPromptBundle("validation-engine", input, { chainContext });
}

export function buildTechStackPromptBundle(input: TechStackRecommendationInput, chainContext?: string): PromptBundle {
  return createPromptBundle("tech-stack-recommender", input, { chainContext });
}

export function buildMarketingPromptBundle(input: MarketingStrategyInput, chainContext?: string): PromptBundle {
  return createPromptBundle("marketing-strategist", input, { chainContext });
}

export function buildExecutionPlanPromptBundle(input: ExecutionPlanGenerationInput, chainContext?: string): PromptBundle {
  return createPromptBundle("execution-planner", input, { chainContext });
}
