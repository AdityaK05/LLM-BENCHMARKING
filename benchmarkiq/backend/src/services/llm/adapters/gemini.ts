// backend/src/services/llm/adapters/gemini.ts
import { GoogleGenerativeAI } from "@google/generative-ai";
import { LLMAdapter, LLMRequest, LLMResponse } from "../types";
import { withRetry } from "../retry";
import { createLogger } from "../logger";

const log = createLogger("gemini-adapter");

export class GeminiAdapter implements LLMAdapter {
  public name: string;
  public slug: string;

  private client: GoogleGenerativeAI;
  private modelId: string;

  constructor(config: { name: string; slug: string; modelId: string }) {
    this.name = config.name;
    this.slug = config.slug;
    this.modelId = config.modelId;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      log.warn("GEMINI_API_KEY not set — adapter will fail at runtime");
    }
    this.client = new GoogleGenerativeAI(apiKey || "");
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const start = Date.now();

    try {
      const result = await withRetry(async () => {
        const model = this.client.getGenerativeModel({
          model: this.modelId,
          generationConfig: {
            temperature: request.temperature,
            maxOutputTokens: request.maxTokens,
          },
        });

        // Use AbortController for 30000ms timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        try {
          const response = await model.generateContent(
            {
              contents: [
                ...(request.systemPrompt
                  ? [{ role: "user" as const, parts: [{ text: `System: ${request.systemPrompt}` }] }]
                  : []),
                { role: "user" as const, parts: [{ text: request.prompt }] },
              ],
            },
            { signal: controller.signal }
          );

          clearTimeout(timeoutId);
          return response;
        } catch (err) {
          clearTimeout(timeoutId);
          throw err;
        }
      });

      const latencyMs = Date.now() - start;
      const response = result.response;
      const text = response.text();
      const tokensUsed =
        (response.usageMetadata?.promptTokenCount || 0) +
        (response.usageMetadata?.candidatesTokenCount || 0);

      log.info(`Generated response`, { latencyMs, tokensUsed });

      return { text, tokensUsed, latencyMs, model: this.modelId };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const message = error instanceof Error ? error.message : String(error);

      // Classify error types
      let errorType = message;
      if (message.includes("RATE_LIMIT") || message.includes("429")) {
        errorType = "RATE_LIMIT_EXCEEDED";
      } else if (message.includes("SAFETY") || message.includes("blocked")) {
        errorType = "SAFETY_BLOCKED";
      } else if (message.includes("abort") || message.includes("timeout")) {
        errorType = "TIMEOUT";
      }

      log.error(`Generation failed: ${errorType}`);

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
