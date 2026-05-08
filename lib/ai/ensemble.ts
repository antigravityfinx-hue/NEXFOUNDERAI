import { AiClientError, generateJsonCompletionWithModel } from "@/lib/ai/client";
import type { GenerationMode } from "@/lib/ai/models";
import type { PromptMessage } from "@/lib/ai/prompt-engineering/types";

export type GenerationOption<T> = {
  optionId: string;
  model: string;
  data: T;
};

export type StartupGenerationBatch<T> = {
  mode: GenerationMode;
  options: GenerationOption<T>[];
  judgeModel: string;
};

export type JudgeVerdict = {
  winnerId: string;
  reason: string;
  judgeModel: string;
  advice: string;
  reviews: Array<{
    optionId: string;
    score: number;
    strength: string;
    risk: string;
  }>;
};

function tryParseJson<T>(text: string): T | null {
  const cleaned = text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // no-op
  }

  const start = cleaned.indexOf("{");
  if (start === -1) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaping = false;

  for (let index = start; index < cleaned.length; index += 1) {
    const ch = cleaned[index];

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
        try {
          return JSON.parse(cleaned.slice(start, index + 1)) as T;
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

function optionIdForIndex(index: number): string {
  return String.fromCharCode(65 + index);
}

export async function runGenerators<T>(messages: PromptMessage[], models: string[]): Promise<GenerationOption<T>[]> {
  console.info(`[ai:ensemble] generators:start count=${models.length} models=${models.join(",")}`);

  const results = await Promise.allSettled(
    models.map((model, index) => generateJsonCompletionWithModel(messages, model, index))
  );

  const options: GenerationOption<T>[] = [];
  const failedModels: string[] = [];

  for (let index = 0; index < results.length; index += 1) {
    const result = results[index];
    const model = models[index];

    if (result.status !== "fulfilled") {
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      failedModels.push(`${model}: ${reason}`);
      console.warn(`[ai:ensemble] generator:failed option=${optionIdForIndex(index)} model=${model} reason=${reason}`);
      continue;
    }

    const parsed = tryParseJson<T>(result.value.text);
    if (!parsed) {
      failedModels.push(`${model}: invalid JSON response`);
      console.warn(`[ai:ensemble] generator:invalid-json option=${optionIdForIndex(index)} model=${model}`);
      continue;
    }

    options.push({
      optionId: optionIdForIndex(index),
      model,
      data: parsed,
    });
  }

  if (!options.length) {
    throw new AiClientError(
      "All selected generator models failed to produce valid output",
      "ENSEMBLE_FAILED",
      failedModels.slice(0, 3).join(" | ")
    );
  }

  console.info(`[ai:ensemble] generators:done success=${options.length}/${models.length}`);
  return options;
}

export async function runJudge<T>(
  options: GenerationOption<T>[],
  inputSummary: string,
  judgeModel: string
): Promise<JudgeVerdict> {
  if (options.length === 1) {
    return {
      winnerId: options[0].optionId,
      reason: "Only one model was selected, so that output is used directly.",
      judgeModel,
      advice: "Use this option, then validate demand with 5-10 target users before building.",
      reviews: [
        {
          optionId: options[0].optionId,
          score: 84,
          strength: "Only available candidate; covers core startup fields clearly.",
          risk: "No side-by-side benchmark available.",
        },
      ],
    };
  }

  console.info(`[ai:judge] start judgeModel=${judgeModel} options=${options.length}`);

  const optionsPayload = options.map((option) => ({
    optionId: option.optionId,
    model: option.model,
    output: option.data,
  }));

  const judgeMessages: PromptMessage[] = [
    {
      role: "system",
      content:
        "You are an expert startup analyst. Compare all options and choose exactly one best startup based on market viability, originality, clarity of problem-solution fit, and monetization strength. Respond with valid JSON only using this shape: {\"winnerId\":\"A\",\"reason\":\"one concise sentence\",\"advice\":\"two concise action sentences\",\"reviews\":[{\"optionId\":\"A\",\"score\":86,\"strength\":\"short\",\"risk\":\"short\"}]}. Include one review object per option. score must be an integer from 0 to 100.",
    },
    {
      role: "user",
      content: `User profile: ${inputSummary}\n\nOptions:\n${JSON.stringify(optionsPayload, null, 2)}`,
    },
  ];

  const judgeResult = await generateJsonCompletionWithModel(judgeMessages, judgeModel, 2);
  const parsed = tryParseJson<{
    winnerId: string;
    reason?: string;
    advice?: string;
    reviews?: Array<{ optionId: string; score: number; strength: string; risk: string }>;
  }>(judgeResult.text);

  if (parsed) {
    const winnerExists = options.some((option) => option.optionId === parsed.winnerId);
    if (winnerExists) {
      const reviewById = new Map((parsed.reviews ?? []).map((review) => [review.optionId, review]));
      const normalizedReviews = options.map((option) => {
        const review = reviewById.get(option.optionId);
        if (!review) {
          return {
            optionId: option.optionId,
            score: 70,
            strength: "Viable concept with some promising elements.",
            risk: "Needs clearer validation data and sharper go-to-market assumptions.",
          };
        }

        const normalizedScore = Number.isFinite(review.score)
          ? Math.max(0, Math.min(100, Math.round(review.score)))
          : 70;

        return {
          optionId: option.optionId,
          score: normalizedScore,
          strength: review.strength?.trim() || "Solid concept with identifiable upside.",
          risk: review.risk?.trim() || "Core assumptions still require real-world validation.",
        };
      });

      console.info(`[ai:judge] winner=${parsed.winnerId} judgeModel=${judgeModel}`);
      return {
        winnerId: parsed.winnerId,
        reason: parsed.reason || "Judge selected this option as the strongest overall.",
        judgeModel,
        advice: parsed.advice?.trim() || "Choose the option with strongest demand signal and quickest path to a paid pilot.",
        reviews: normalizedReviews,
      };
    }
  }

  console.warn("[ai:judge] inconclusive-response returning manual-review-required error");
  throw new AiClientError(
    "Judge returned an inconclusive verdict. Please review the options manually and choose the best fit.",
    "INCONCLUSIVE_JUDGMENT"
  );
}
