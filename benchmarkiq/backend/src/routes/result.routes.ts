// backend/src/routes/result.routes.ts
import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();

// GET /api/results — query results with filters (authenticated)
router.get("/", authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const { modelId, runId, category } = req.query;

    const where: Record<string, unknown> = {
      run: { userId: req.userId },
      error: null, // only successful results by default
    };

    if (modelId) where.modelId = modelId;
    if (runId) where.runId = runId;
    if (category) {
      where.run = {
        ...(where.run as Record<string, unknown>),
        prompt: { category },
      };
    }

    const results = await prisma.result.findMany({
      where,
      include: {
        model: { select: { id: true, name: true, provider: true, costPerToken: true } },
        run: {
          include: {
            prompt: { select: { text: true, category: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    res.json({ results });
  } catch (error) {
    next(error);
  }
});

// GET /api/results/dashboard — aggregated stats for authenticated user
router.get("/dashboard", authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const userId = req.userId as string;

    const [totalRuns, completedRuns, totalPrompts, recentRuns, allResults] =
      await Promise.all([
        prisma.benchmarkRun.count({ where: { userId } }),
        prisma.benchmarkRun.count({ where: { userId, status: "DONE" } }),
        prisma.prompt.count(),
        prisma.benchmarkRun.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            prompt: { select: { text: true, category: true } },
            _count: { select: { results: true } },
          },
        }),
        prisma.result.findMany({
          where: { run: { userId }, error: null },
          select: {
            modelId: true,
            latencyMs: true,
            tokenCount: true,
            accuracyScore: true,
            semanticScore: true,
            model: { select: { name: true, provider: true } },
          },
        }),
      ]);

    // Aggregate per-model stats
    const modelMap = new Map<
      string,
      {
        name: string;
        provider: string;
        runs: number;
        avgLatency: number;
        avgAccuracy: number;
        avgSemantic: number;
      }
    >();

    for (const r of allResults) {
      const existing = modelMap.get(r.modelId) || {
        name: r.model.name,
        provider: r.model.provider,
        runs: 0,
        avgLatency: 0,
        avgAccuracy: 0,
        avgSemantic: 0,
      };
      existing.runs++;
      existing.avgLatency += r.latencyMs || 0;
      existing.avgAccuracy += r.accuracyScore || 0;
      existing.avgSemantic += r.semanticScore || 0;
      modelMap.set(r.modelId, existing);
    }

    const modelStats = Array.from(modelMap.entries()).map(([id, s]) => ({
      modelId: id,
      name: s.name,
      provider: s.provider,
      totalRuns: s.runs,
      avgLatency: s.runs > 0 ? Math.round(s.avgLatency / s.runs) : 0,
      avgAccuracy: s.runs > 0 ? parseFloat((s.avgAccuracy / s.runs).toFixed(2)) : 0,
      avgSemantic: s.runs > 0 ? parseFloat((s.avgSemantic / s.runs).toFixed(2)) : 0,
    }));

    // Category distribution
    const categoryDistribution = await prisma.prompt.groupBy({
      by: ["category"],
      _count: { category: true },
    });

    res.json({
      overview: {
        totalRuns,
        completedRuns,
        totalPrompts,
        totalModels: modelMap.size,
      },
      recentRuns,
      modelStats,
      categoryDistribution: categoryDistribution.map((c) => ({
        category: c.category,
        count: c._count.category,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
