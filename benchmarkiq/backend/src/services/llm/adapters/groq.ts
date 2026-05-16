// backend/src/services/llm/adapters/groq.ts
import Groq from "groq-sdk";
import { LLMAdapter, LLMRequest, LLMResponse } from "../types";
import { withRetry } from "../retry";
import { createLogger } from "../logger";

const log = createLogger("groq-adapter");

export class GroqAdapter implements LLMAdapter {
  public name: string;
  public slug: string;

  private client: Groq;
  private modelId: string;

  constructor(config: { name: string; slug: string; modelId: string }) {
    this.name = config.name;
    this.slug = config.slug;
    this.modelId = config.modelId;
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      log.warn("GROQ_API_KEY not set — adapter will fail at runtime");
    }
    this.client = new Groq({
      apiKey: apiKey || "",
      timeout: 30000, // SDK-level timeout: 30s
    });
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const start = Date.now();

    try {
      const result = await withRetry(async () => {
        const completion = await this.client.chat.completions.create({
          model: this.modelId,
          messages: [
            ...(request.systemPrompt
              ? [{ role: "system" as const, content: request.systemPrompt }]
              : []),
            { role: "user" as const, content: request.prompt },
          ],
          temperature: request.temperature,
          max_tokens: request.maxTokens,
        });

        return completion;
      });

      const latencyMs = Date.now() - start;
      const text = result.choices?.[0]?.message?.content || "";
      const tokensUsed =
        (result.usage?.prompt_tokens || 0) +
        (result.usage?.completion_tokens || 0);

      log.info(`Generated response`, { latencyMs, tokensUsed });

      return { text, tokensUsed, latencyMs, model: this.modelId };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const message = error instanceof Error ? error.message : String(error);

      let errorType = message;
      if (message.includes("rate_limit") || message.includes("429")) {
        errorType = "RATE_LIMIT_EXCEEDED";
      } else if (message.includes("timeout") || message.includes("abort")) {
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
