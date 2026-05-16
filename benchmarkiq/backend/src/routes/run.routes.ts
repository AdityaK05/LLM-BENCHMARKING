// backend/src/routes/run.routes.ts
import { Router, Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { z } from "zod";
import { Queue } from "bullmq";
import { BenchmarkJobData, processBenchmarkJob } from "../queues/benchmarkQueue";

const router = Router();

// Queue reference — injected from index.ts
let benchmarkQueue: Queue<BenchmarkJobData> | null = null;
export function setQueue(queue: Queue<BenchmarkJobData> | null): void {
  benchmarkQueue = queue;
}

const createRunSchema = z.object({
  promptId: z.string().uuid("Invalid prompt ID"),
  modelSlugs: z
    .array(z.string().min(1))
    .min(1, "Select at least one model")
    .max(10, "Maximum 10 models per run"),
  temperature: z.number().min(0).max(1).default(0.7),
  maxTokens: z.number().int().min(50).max(2000).default(512),
  systemPrompt: z.string().optional(),
});

// POST /api/runs — trigger a new benchmark run
router.post("/", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = createRunSchema.parse(req.body);

    const prompt = await prisma.prompt.findUnique({ where: { id: body.promptId } });
    if (!prompt) throw new AppError("Prompt not found", 404);

    // Verify all model slugs exist in DB
    const models = await prisma.model.findMany({
      where: { slug: { in: body.modelSlugs }, isActive: true },
    });
    if (models.length === 0) throw new AppError("No valid active models selected", 400);

    const run = await prisma.benchmarkRun.create({
      data: {
        userId: req.userId as string,
        promptId: body.promptId,
        status: "PENDING",
      },
    });

    const jobData: BenchmarkJobData = {
      runId: run.id,
      promptText: prompt.text,
      modelSlugs: models.map((m) => m.slug),
      temperature: body.temperature,
      maxTokens: body.maxTokens,
      systemPrompt: body.systemPrompt,
    };

    // Queue or run synchronously
    if (benchmarkQueue) {
      await benchmarkQueue.add("benchmark", jobData);
    } else {
      // Fire-and-forget synchronous execution
      processBenchmarkJob(jobData).catch(() => {});
    }

    res.status(201).json({
      run: { id: run.id, status: "PENDING" },
      modelsQueued: models.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
      return;
    }
    next(error);
  }
});

// GET /api/runs — list runs for the authenticated user
router.get("/", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, limit = "20", offset = "0" } = req.query;
    const where: Record<string, unknown> = { userId: req.userId };
    if (status) where.status = status;

    const [runs, total] = await Promise.all([
      prisma.benchmarkRun.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: parseInt(limit as string, 10),
        skip: parseInt(offset as string, 10),
        include: {
          prompt: { select: { text: true, category: true } },
          _count: { select: { results: true } },
        },
      }),
      prisma.benchmarkRun.count({ where }),
    ]);

    res.json({ runs, total });
  } catch (error) {
    next(error);
  }
});

// GET /api/runs/:id — full run details with results
router.get("/:id", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const run = await prisma.benchmarkRun.findFirst({
      where: { id: req.params.id as string, userId: req.userId },
      include: {
        prompt: true,
        results: {
          include: {
            model: { select: { id: true, name: true, provider: true, slug: true, costPerToken: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!run) throw new AppError("Benchmark run not found", 404);
    res.json({ run });
  } catch (error) {
    next(error);
  }
});

// GET /api/runs/:id/status — lightweight polling endpoint
router.get("/:id/status", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const run = await prisma.benchmarkRun.findFirst({
      where: { id: req.params.id as string, userId: req.userId },
      select: { id: true, status: true },
    });
    if (!run) throw new AppError("Run not found", 404);

    const completedCount = await prisma.result.count({ where: { runId: run.id } });

    // Get modelSlugs count from results + pending (we don't store totalCount, estimate from results)
    const results = await prisma.result.findMany({
      where: { runId: run.id },
      select: {
        modelId: true,
        latencyMs: true,
        error: true,
        model: { select: { name: true, slug: true } },
      },
    });

    res.json({
      runId: run.id,
      status: run.status,
      completedCount,
      results: results.map((r) => ({
        model: r.model.name,
        slug: r.model.slug,
        latencyMs: r.latencyMs,
        error: r.error,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
