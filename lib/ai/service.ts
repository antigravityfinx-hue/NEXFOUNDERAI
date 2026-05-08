import JSON5 from "json5";

import {
  buildExecutionPlanPromptBundle,
  buildMarketingPromptBundle,
  buildRoadmapPromptBundle,
  buildStartupPromptBundle,
  buildTechStackPromptBundle,
  buildValidationPromptBundle,
} from "@/lib/ai/prompts";
import { AiClientError, generateJsonCompletion } from "@/lib/ai/client";
import { runGenerators, type StartupGenerationBatch } from "@/lib/ai/ensemble";
import { resolveGenerationConfig } from "@/lib/ai/models";
import type { PromptBundle } from "@/lib/ai/prompt-engineering/types";
import type {
  ExecutionPlanGenerationInput,
  ExecutionPlanOutput,
  MarketingStrategyInput,
  MarketingStrategyOutput,
  RoadmapGenerationInput,
  RoadmapGenerationOutput,
  StartupGenerationInput,
  StartupGenerationOutput,
  TechStackRecommendationInput,
  TechStackRecommendationOutput,
  ValidationScoringInput,
  ValidationScoringOutput,
} from "@/lib/ai/schemas";

export class AiServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: string
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

function extractFirstJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start === -1) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaping = false;

  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];

    if (inString) {
      if (escaping) {
        escaping = false;
        continue;
      }
      if (ch === "\\") {
        escaping = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{") {
      depth += 1;
      continue;
    }

    if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }

  return null;
}

function safeJsonParse<T>(text: string): T {
  const normalized = text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();

  try {
    return JSON.parse(normalized) as T;
  } catch {
    try {
      return JSON5.parse(normalized) as T;
    } catch {
      // Continue to extracted JSON fallback.
    }

    const extracted = extractFirstJsonObject(normalized);
    if (extracted) {
      try {
        return JSON.parse(extracted) as T;
      } catch {
        try {
          return JSON5.parse(extracted) as T;
        } catch {
          // Fall through to a structured error below.
        }
      }
    }

    throw new AiServiceError("Model returned invalid JSON", "INVALID_JSON", normalized.slice(0, 500));
  }
}

async function runPrompt<T>(bundle: PromptBundle): Promise<{ data: T; model: string; provider: string }> {
  try {
    const result = await generateJsonCompletion(bundle.messages);
    const data = safeJsonParse<T>(result.text);
    return { data, model: result.model, provider: result.provider };
  } catch (error) {
    if (error instanceof AiClientError) {
      throw new AiServiceError(error.message, error.code, error.details);
    }
    if (error instanceof AiServiceError) {
      throw error;
    }
    throw new AiServiceError("Unknown AI service error", "INTERNAL_ERROR");
  }
}

export async function generateStartup(
  input: StartupGenerationInput
): Promise<{ data: StartupGenerationOutput; model: string; provider: string }> {
  return runPrompt<StartupGenerationOutput>(buildStartupPromptBundle(input));
}

export async function generateStartupBatch(
  input: StartupGenerationInput
): Promise<StartupGenerationBatch<StartupGenerationOutput>> {
  try {
    const config = resolveGenerationConfig(input);
    const bundle = buildStartupPromptBundle(input);
    const options = await runGenerators<StartupGenerationOutput>(bundle.messages, config.generatorModels);

    return {
      mode: config.mode,
      options,
      judgeModel: config.judgeModel,
    };
  } catch (error) {
    if (error instanceof AiClientError) {
      throw new AiServiceError(error.message, error.code, error.details);
    }
    throw error;
  }
}

export async function generateRoadmap(
  input: RoadmapGenerationInput,
  chainContext?: string
): Promise<{ data: RoadmapGenerationOutput; model: string; provider: string }> {
  return runPrompt<RoadmapGenerationOutput>(buildRoadmapPromptBundle(input, chainContext));
}

export async function scoreValidation(
  input: ValidationScoringInput,
  chainContext?: string
): Promise<{ data: ValidationScoringOutput; model: string; provider: string }> {
  return runPrompt<ValidationScoringOutput>(buildValidationPromptBundle(input, chainContext));
}

export async function generateMarketingStrategy(
  input: MarketingStrategyInput,
  chainContext?: string
): Promise<{ data: MarketingStrategyOutput; model: string; provider: string }> {
  return runPrompt<MarketingStrategyOutput>(buildMarketingPromptBundle(input, chainContext));
}

export async function recommendTechStack(
  input: TechStackRecommendationInput,
  chainContext?: string
): Promise<{ data: TechStackRecommendationOutput; model: string; provider: string }> {
  return runPrompt<TechStackRecommendationOutput>(buildTechStackPromptBundle(input, chainContext));
}

export async function generateExecutionPlan(
  input: ExecutionPlanGenerationInput,
  chainContext?: string
): Promise<{ data: ExecutionPlanOutput; model: string; provider: string }> {
  return runPrompt<ExecutionPlanOutput>(buildExecutionPlanPromptBundle(input, chainContext));
}
