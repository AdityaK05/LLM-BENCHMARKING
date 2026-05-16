// backend/src/services/llm/retry.ts
import { createLogger } from "./logger";

const log = createLogger("retry");

interface RetryOptions {
  maxAttempts: number;       // default 3
  baseDelayMs: number;       // default 1000 — exponential: 1s, 2s, 4s
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_OPTIONS: RetryOptions = {
  maxAttempts: 3,
  baseDelayMs: 1000,
};

/**
 * Shared retry utility with exponential backoff.
 * Used by all LLM adapters.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === opts.maxAttempts) {
        log.error(`All ${opts.maxAttempts} attempts failed`, {
          error: lastError.message,
        });
        throw lastError;
      }

      const delay = opts.baseDelayMs * Math.pow(2, attempt - 1);
      log.warn(`Attempt ${attempt}/${opts.maxAttempts} failed, retrying in ${delay}ms`, {
        error: lastError.message,
      });

      if (opts.onRetry) {
        opts.onRetry(attempt, lastError);
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
