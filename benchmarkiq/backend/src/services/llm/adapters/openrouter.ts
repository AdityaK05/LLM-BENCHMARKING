// backend/src/services/llm/adapters/openrouter.ts
import { LLMAdapter, LLMRequest, LLMResponse } from "../types";
import { withRetry } from "../retry";
import { createLogger } from "../logger";

const log = createLogger("openrouter-adapter");

const BASE_URL = "https://openrouter.ai/api/v1/chat/completions";

/**
 * OpenRouter adapter — supports multiple models via constructor parameter.
 * Uses raw fetch (OpenAI-compatible API).
 */
export class OpenRouterAdapter implements LLMAdapter {
  public name: string;
  public slug: string;

  private modelId: string;

  constructor(config: { name: string; slug: string; modelId: string }) {
    this.name = config.name;
    this.slug = config.slug;
    this.modelId = config.modelId;

    if (!process.env.OPENROUTER_API_KEY) {
      log.warn("OPENROUTER_API_KEY not set — adapter will fail at runtime");
    }
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const start = Date.now();
    const apiKey = process.env.OPENROUTER_API_KEY || "";

    try {
      const result = await withRetry(async () => {
        // AbortController for 30s timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        try {
          const response = await fetch(BASE_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
              "HTTP-Referer": process.env.FRONTEND_URL || "http://localhost:3000",
              "X-Title": "BenchmarkIQ",
            },
            body: JSON.stringify({
              model: this.modelId,
              messages: [
                ...(request.systemPrompt
                  ? [{ role: "system", content: request.systemPrompt }]
                  : []),
                { role: "user", content: request.prompt },
              ],
              temperature: request.temperature,
              max_tokens: request.maxTokens,
            }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(
              `OpenRouter API ${response.status}: ${errorBody}`
            );
          }

          return response.json();
        } catch (err) {
          clearTimeout(timeoutId);
          throw err;
        }
      });

      const latencyMs = Date.now() - start;
      const text = (result as any).choices?.[0]?.message?.content || "";
      const tokensUsed = (result as any).usage?.total_tokens || 0;

      log.info(`Generated response`, { latencyMs, tokensUsed, model: this.modelId });

      return { text, tokensUsed, latencyMs, model: this.modelId };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const message = error instanceof Error ? error.message : String(error);

      let errorType = message;
      if (message.includes("429") || message.includes("rate")) {
        errorType = "RATE_LIMIT_EXCEEDED";
      } else if (message.includes("abort") || message.includes("timeout")) {
        errorType = "TIMEOUT";
      }

      log.error(`Generation failed: ${errorType}`, { model: this.modelId });

      return {
        text: "",
        tokensUsed: 0,
        latencyMs,
        model: this.modelId,
        error: errorType,
      };
    }
  }
}
