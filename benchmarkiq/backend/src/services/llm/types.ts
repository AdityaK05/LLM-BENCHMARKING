// backend/src/services/llm/types.ts

export interface LLMRequest {
  prompt: string;
  temperature: number;    // 0.0 - 1.0
  maxTokens: number;      // default 512
  systemPrompt?: string;
}

export interface LLMResponse {
  text: string;
  tokensUsed: number;
  latencyMs: number;
  model: string;
  error?: string;
}

export interface LLMAdapter {
  name: string;
  slug: string;
  generate(request: LLMRequest): Promise<LLMResponse>;
}
