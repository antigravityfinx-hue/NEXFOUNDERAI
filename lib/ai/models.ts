export const GENERATION_MODES = ["single", "dual", "multi"] as const;
export type GenerationMode = (typeof GENERATION_MODES)[number];

export const AVAILABLE_MODELS = [
  "google/gemini-2.0-flash-001",
  "anthropic/claude-3-5-haiku",
  "openai/gpt-4o-mini",
] as const;

export type AvailableModelId = (typeof AVAILABLE_MODELS)[number];

export const MODEL_LABELS: Record<AvailableModelId, string> = {
  "google/gemini-2.0-flash-001": "Gemini Flash",
  "anthropic/claude-3-5-haiku": "Claude Haiku",
  "openai/gpt-4o-mini": "GPT-4o mini",
};

export const DEFAULT_GENERATOR_MODELS: Record<GenerationMode, AvailableModelId[]> = {
  single: ["google/gemini-2.0-flash-001"],
  dual: ["google/gemini-2.0-flash-001", "anthropic/claude-3-5-haiku"],
  multi: ["google/gemini-2.0-flash-001", "anthropic/claude-3-5-haiku", "openai/gpt-4o-mini"],
};

export const DEFAULT_JUDGE_MODEL: AvailableModelId = "openai/gpt-4o-mini";

function isAvailableModel(model: string): model is AvailableModelId {
  return (AVAILABLE_MODELS as readonly string[]).includes(model);
}

function validateGeneratorCount(mode: GenerationMode, count: number): boolean {
  if (mode === "single") return count === 1;
  if (mode === "dual") return count === 2;
  return count >= 3;
}

export type ResolvedGenerationConfig = {
  mode: GenerationMode;
  generatorModels: AvailableModelId[];
  judgeModel: AvailableModelId;
};

export function resolveGenerationConfig(input: {
  generationMode?: GenerationMode;
  generatorModels?: string[];
  judgeModel?: string;
}): ResolvedGenerationConfig {
  const mode = input.generationMode ?? "dual";
  const provided = input.generatorModels?.filter((m) => m.trim().length > 0) ?? [];
  const selected = (provided.length ? provided : DEFAULT_GENERATOR_MODELS[mode]).map((m) => m.trim());

  if (!validateGeneratorCount(mode, selected.length)) {
    throw new Error(
      mode === "single"
        ? "Single mode requires exactly 1 generator model."
        : mode === "dual"
          ? "Dual mode requires exactly 2 generator models."
          : "Multi mode requires at least 3 generator models."
    );
  }

  const unique = [...new Set(selected)];
  if (unique.length !== selected.length) {
    throw new Error("Generator models must be unique.");
  }

  for (const model of selected) {
    if (!isAvailableModel(model)) {
      throw new Error(`Unsupported generator model: ${model}`);
    }
  }

  const judgeModel = (input.judgeModel ?? DEFAULT_JUDGE_MODEL).trim();
  if (!isAvailableModel(judgeModel)) {
    throw new Error(`Unsupported judge model: ${judgeModel}`);
  }

  return {
    mode,
    generatorModels: selected as AvailableModelId[],
    judgeModel,
  };
}
