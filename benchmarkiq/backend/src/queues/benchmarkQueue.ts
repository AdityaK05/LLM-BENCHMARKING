// backend/src/queues/benchmarkQueue.ts
import { Queue, Worker, Job } from "bullmq";
import IORedis from "ioredis";
import prisma from "../lib/prisma";
import { registry } from "../services/llm/registry";
import { createLogger } from "../services/llm/logger";

const log = createLogger("benchmark-queue");

export interface BenchmarkJobData {
  runId: string;
  promptText: string;
  modelSlugs: string[];
  temperature: number;
  maxTokens: number;
  systemPrompt?: string;
}

let connection: IORedis | null = null;

function getConnection(): IORedis {
  if (!connection) {
    const url = process.env.UPSTASH_REDIS_URL;
    if (!url) throw new Error("UPSTASH_REDIS_URL not set");
    connection = new IORedis(url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      tls: url.startsWith("rediss://") ? {} : undefined,
    });
  }
  return connection;
}

// ── Queue ──────────────────────────────────────
export function createBenchmarkQueue(): Queue<BenchmarkJobData> | null {
  try {
    const queue = new Queue<BenchmarkJobData>("benchmark-runs", {
      connection: getConnection(),
      defaultJobOptions: {
        removeOnComplete: { count: 200 },
        removeOnFail: { count: 50 },
        attempts: 1,
      },
    });
    log.info("Benchmark queue initialized");
    return queue;
  } catch {
    log.warn("Redis not available — benchmarks will run synchronously");
    return null;
  }
}

// ── Worker ─────────────────────────────────────
export function startBenchmarkWorker(): Worker<BenchmarkJobData> | null {
  try {
    const worker = new Worker<BenchmarkJobData>(
      "benchmark-runs",
      async (job: Job<BenchmarkJobData>) => {
        await processBenchmarkJob(job.data);
      },
      { connection: getConnection(), concurrency: 2 }
    );

    worker.on("completed", (job) => {
      log.info(`Job completed: ${job.id}`);
    });

    worker.on("failed", (job, err) => {
      log.error(`Job failed: ${job?.id}`, { error: err.message });
    });

    log.info("Benchmark worker started");
    return worker;
  } catch {
    log.warn("Could not start benchmark worker");
    return null;
  }
}

// ── Job Processor ──────────────────────────────
export async function processBenchmarkJob(
  data: BenchmarkJobData
): Promise<void> {
  const { runId, promptText, modelSlugs, temperature, maxTokens, systemPrompt } = data;

  try {
    // Mark as RUNNING
    await prisma.benchmarkRun.update({
      where: { id: runId },
      data: { status: "RUNNING" },
    });

    // Use Promise.allSettled — never reject on individual model failure
    const results = await Promise.allSettled(
      modelSlugs.map(async (slug, index) => {
        // Stagger requests by 500ms to avoid instant rate limits (especially Gemini free tier)
        if (index > 0) {
          await new Promise((resolve) => setTimeout(resolve, index * 500));
        }

        const adapter = registry.getAdapter(slug);
        if (!adapter) {
          return { slug, error: `Adapter not found: ${slug}` };
        }

        const response = await adapter.generate({
          prompt: promptText,
          temperature,
          maxTokens,
          systemPrompt,
        });

        // Look up Model record by slug
        const model = await prisma.model.findUnique({ where: { slug } });
        if (!model) {
          return { slug, error: `Model DB record not found: ${slug}` };
        }

        // Write Result to DB
        await prisma.result.create({
          data: {
            runId,
            modelId: model.id,
            response: response.text || null,
            latencyMs: response.latencyMs,
            tokenCount: response.tokensUsed,
            error: response.error || null,
          },
        });

        return { slug, success: true };
      })
    );

    // Check if any succeeded
    const hasAnySuccess = results.some(
      (r) => r.status === "fulfilled" && (r.value as Record<string, unknown>).success
    );

    await prisma.benchmarkRun.update({
      where: { id: runId },
      data: { status: hasAnySuccess ? "DONE" : "FAILED" },
    });
  } catch (error) {
    log.error(`Critical job failure for run ${runId}`, {
      error: error instanceof Error ? error.message : String(error),
    });

    await prisma.benchmarkRun.update({
      where: { id: runId },
      data: { status: "FAILED" },
    });
  }
}
