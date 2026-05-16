// backend/src/services/llm/registry.ts
import { LLMAdapter } from "./types";
import { GeminiAdapter } from "./adapters/gemini";
import { GroqAdapter } from "./adapters/groq";
import { OpenRouterAdapter } from "./adapters/openrouter";
import { createLogger } from "./logger";

const log = createLogger("model-registry");

/**
 * Central registry of all LLM adapters.
 * Instantiates each adapter once and provides lookup by slug.
 */
export class ModelRegistry {
  private adapters: Map<string, LLMAdapter> = new Map();

  constructor() {
    this.register(
      new GeminiAdapter({
        name: "Gemini 2.0 Flash",
        slug: "gemini-2.0-flash",
        modelId: "gemini-2.0-flash",
      })
    );
    this.register(
      new GeminiAdapter({
        name: "Gemini 1.5 Pro",
        slug: "gemini-1.5-pro",
        modelId: "gemini-pro-latest",
      })
    );
    this.register(
      new GroqAdapter({
        name: "Llama 3.3 70B",
        slug: "llama-3.3-70b-versatile",
        modelId: "llama-3.3-70b-versatile",
      })
    );
    this.register(
      new GroqAdapter({
        name: "Llama 3.1 8B",
        slug: "llama-3.1-8b-instant",
        modelId: "llama-3.1-8b-instant",
      })
    );
    this.register(
      new OpenRouterAdapter({
        name: "DeepSeek V3",
        slug: "deepseek/deepseek-chat-v3-0324",
        modelId: "deepseek/deepseek-chat",
      })
    );
    this.register(
      new OpenRouterAdapter({
        name: "Mixtral 8x7B",
        slug: "mistralai/mixtral-8x7b-instruct",
        modelId: "mistralai/mixtral-8x22b-instruct",
      })
    );

    log.info(`Registry initialized with ${this.adapters.size} adapters`);
  }

  private register(adapter: LLMAdapter): void {
    this.adapters.set(adapter.slug, adapter);
  }

  getAdapter(slug: string): LLMAdapter | null {
    return this.adapters.get(slug) || null;
  }

  listAdapters(): { slug: string; name: string }[] {
    return Array.from(this.adapters.values()).map((a) => ({
      slug: a.slug,
      name: a.name,
    }));
  }
}

// Singleton instance
export const registry = new ModelRegistry();
