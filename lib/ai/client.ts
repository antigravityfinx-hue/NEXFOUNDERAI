import type { PromptMessage } from "@/lib/ai/prompt-engineering/types";

type AiClientConfig = {
  apiKey: string;
  model: string;
  baseUrl: string;
  provider: "google" | "openrouter";
};

export type AiCompletionResult = {
  text: string;
  model: string;
  provider: "google" | "openrouter";
};

export class AiClientError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: string
  ) {
    super(message);
    this.name = "AiClientError";
  }
}

function getConfig(): AiClientConfig {
  const provider = (process.env.AI_PROVIDER || "openrouter").toLowerCase() as "google" | "openrouter";

  if (provider === "google") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new AiClientError("Missing GEMINI_API_KEY", "MISSING_API_KEY");
    }

    return {
      apiKey,
      model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
      baseUrl: process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com",
      provider: "google",
    };
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new AiClientError("Missing OPENROUTER_API_KEY", "MISSING_API_KEY");
  }

  return {
    apiKey,
    model: process.env.GEMINI_MODEL || "google/gemini-2.0-flash-001",
    baseUrl: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
    provider: "openrouter",
  };
}

function normalizeMessages(messages: PromptMessage[]): PromptMessage[] {
  return messages.filter((message) => message.content.trim().length > 0);
}

function extractUpstreamError(details: string): string {
  try {
    const json = JSON.parse(details) as { error?: { message?: string } };
    return json.error?.message || details;
  } catch {
    return details;
  }
}

function maskKey(key: string): string {
  if (key.length <= 8) {
    return "***";
  }
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

async function requestGoogle(messages: PromptMessage[], config: AiClientConfig): Promise<AiCompletionResult> {
  const endpoint = `${config.baseUrl}/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`;

  const normalized = normalizeMessages(messages);
  const systemPrompt = normalized.filter((msg) => msg.role === "system").map((msg) => msg.content).join("\n\n");
  const conversationalMessages = normalized.filter((msg) => msg.role !== "system");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...(systemPrompt
        ? {
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
          }
        : {}),
      contents: conversationalMessages.length
        ? conversationalMessages.map((message) => ({
            role: message.role === "assistant" ? "model" : "user",
            parts: [{ text: message.content }],
          }))
        : [{ role: "user", parts: [{ text: "Respond with an empty JSON object {}." }] }],
      generationConfig: {
        temperature: 0.5,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const details = await res.text();
    throw new AiClientError("Gemini API request failed", "UPSTREAM_ERROR", details);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AiClientError("Gemini returned empty content", "EMPTY_RESPONSE");
  }

  return {
    text,
    model: config.model,
    provider: config.provider,
  };
}

async function requestOpenRouter(messages: PromptMessage[], config: AiClientConfig): Promise<AiCompletionResult> {
  const endpoint = `${config.baseUrl}/chat/completions`;
  const normalized = normalizeMessages(messages);
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
          "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
          "X-Title": process.env.OPENROUTER_APP_NAME || "LaunchPilot AI",
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.5,
          messages: normalized,
        }),
        cache: "no-store",
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const details = await res.text();
        const upstreamMessage = extractUpstreamError(details);
        const isRetryable = res.status >= 500 || res.status === 429;

        if (attempt < maxAttempts && isRetryable) {
          await new Promise((resolve) => setTimeout(resolve, 700));
          continue;
        }

        throw new AiClientError(
          `OpenRouter request failed (HTTP ${res.status}).`,
          "UPSTREAM_ERROR",
          upstreamMessage.slice(0, 600)
        );
      }

      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };

      const text = json.choices?.[0]?.message?.content;
      if (!text) {
        throw new AiClientError("OpenRouter returned empty content", "EMPTY_RESPONSE");
      }

      return {
        text,
        model: config.model,
        provider: config.provider,
      };
    } catch (error) {
      clearTimeout(timeoutId);

      const isAbort = error instanceof Error && error.name === "AbortError";
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 700));
        continue;
      }

      if (error instanceof AiClientError) {
        throw error;
      }

      throw new AiClientError(
        isAbort ? "OpenRouter request timed out." : "OpenRouter network request failed.",
        "UPSTREAM_ERROR",
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  throw new AiClientError("OpenRouter request failed after retries.", "UPSTREAM_ERROR");
}

export async function generateJsonCompletion(messages: PromptMessage[]): Promise<AiCompletionResult> {
  const config = getConfig();
  if (config.provider === "google") {
    return requestGoogle(messages, config);
  }
  return requestOpenRouter(messages, config);
}

function getOpenRouterKeys(): string[] {
  return [
    process.env.OPENROUTER_API_KEY,
    process.env.OPENROUTER_API_KEY_2,
    process.env.OPENROUTER_API_KEY_3,
  ].filter((key): key is string => Boolean(key?.trim()));
}

export async function generateJsonCompletionWithModel(
  messages: PromptMessage[],
  modelOverride: string,
  preferredKeyIndex = 0
): Promise<AiCompletionResult> {
  const allKeys = getOpenRouterKeys();
  if (!allKeys.length) {
    throw new AiClientError("No OPENROUTER_API_KEY configured", "MISSING_API_KEY");
  }

  const baseUrl = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
  const clampedIndex = Math.min(Math.max(preferredKeyIndex, 0), allKeys.length - 1);
  const orderedKeys = [...allKeys.slice(clampedIndex), ...allKeys.slice(0, clampedIndex)];

  console.info(`[ai:key-rotation] model=${modelOverride} preferred=${clampedIndex} pool=${orderedKeys.length}`);

  let lastError: AiClientError | null = null;

  for (let index = 0; index < orderedKeys.length; index += 1) {
    const apiKey = orderedKeys[index];
    try {
      if (index > 0) {
        console.warn(`[ai:key-rotation] fallback-attempt model=${modelOverride} index=${index} key=${maskKey(apiKey)}`);
      }

      return await requestOpenRouter(messages, {
        apiKey,
        model: modelOverride,
        baseUrl,
        provider: "openrouter",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[ai:key-rotation] failed model=${modelOverride} index=${index} key=${maskKey(apiKey)} error=${message}`);
      lastError = error instanceof AiClientError ? error : new AiClientError(String(error), "UPSTREAM_ERROR");
    }
  }

  throw lastError ?? new AiClientError("All API keys exhausted", "UPSTREAM_ERROR");
}
