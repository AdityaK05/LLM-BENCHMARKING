// backend/src/routes/analytics.routes.ts
import { Router, Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();

// GET /api/analytics/leaderboard?category=REASONING&period=7d
router.get("/leaderboard", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { category, period } = req.query;

    const where: Record<string, unknown> = { error: null };

    if (category) {
      where.run = { prompt: { category } };
    }

    if (period) {
      const days = parseInt((period as string).replace("d", ""), 10) || 30;
      const since = new Date();
      since.setDate(since.getDate() - days);
      where.createdAt = { gte: since };
    }

    const results = await prisma.result.findMany({
      where,
      select: {
        modelId: true,
        latencyMs: true,
        tokenCount: true,
        accuracyScore: true,
        semanticScore: true,
        model: { select: { name: true, slug: true, provider: true } },
      },
    });

    // Aggregate per model
    const modelMap = new Map<string, {
      name: string; slug: string; provider: string;
      totalAccuracy: number; totalLatency: number; totalTokens: number;
      totalSemantic: number; count: number;
    }>();

    for (const r of results) {
      const existing = modelMap.get(r.modelId) || {
        name: r.model.name, slug: r.model.slug, provider: r.model.provider,
        totalAccuracy: 0, totalLatency: 0, totalTokens: 0, totalSemantic: 0, count: 0,
      };
      existing.count++;
      existing.totalAccuracy += r.accuracyScore || 0;
      existing.totalLatency += r.latencyMs || 0;
      existing.totalTokens += r.tokenCount || 0;
      existing.totalSemantic += r.semanticScore || 0;
      modelMap.set(r.modelId, existing);
    }

    const leaderboard = Array.from(modelMap.entries())
      .map(([, s]) => {
        const avgAccuracy = s.count > 0 ? parseFloat((s.totalAccuracy / s.count).toFixed(1)) : 0;
        const avgLatency = s.count > 0 ? Math.round(s.totalLatency / s.count) : 0;
        const avgTokens = s.count > 0 ? Math.round(s.totalTokens / s.count) : 0;
        const avgSemantic = s.count > 0 ? parseFloat((s.totalSemantic / s.count).toFixed(1)) : 0;
        const latencyScore = Math.max(0, 100 - avgLatency / 100);
        const compositeScore = parseFloat(
          (avgAccuracy * 0.4 + latencyScore * 0.3 + avgSemantic * 0.3).toFixed(1)
        );

        return {
          model: { name: s.name, slug: s.slug, provider: s.provider },
          avgAccuracy,
          avgLatency,
          avgTokens,
          avgSemanticScore: avgSemantic,
          totalRuns: s.count,
          compositeScore,
        };
      })
      .sort((a, b) => b.compositeScore - a.compositeScore)
      .map((entry, i) => ({ rank: i + 1, ...entry }));

    res.json({ leaderboard, updatedAt: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/latency-trend?days=14
router.get("/latency-trend", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const days = parseInt((req.query.days as string) || "14", 10);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const results = await prisma.result.findMany({
      where: { createdAt: { gte: since }, error: null },
      select: {
        createdAt: true,
        latencyMs: true,
        model: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    // Group by date + model
    const grouped = new Map<string, Map<string, { total: number; count: number }>>();
    for (const r of results) {
      const dateKey = r.createdAt.toISOString().split("T")[0];
      if (!grouped.has(dateKey)) grouped.set(dateKey, new Map());
      const dayMap = grouped.get(dateKey)!;
      const existing = dayMap.get(r.model.slug) || { total: 0, count: 0 };
      existing.total += r.latencyMs || 0;
      existing.count++;
      dayMap.set(r.model.slug, existing);
    }

    const trend = Array.from(grouped.entries()).map(([date, models]) => {
      const entry: Record<string, unknown> = { date };
      for (const [slug, stats] of models) {
        entry[slug] = Math.round(stats.total / stats.count);
      }
      return entry;
    });

    res.json({ trend });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/token-distribution
router.get("/token-distribution", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const results = await prisma.result.findMany({
      where: { error: null },
      select: {
        tokenCount: true,
        model: { select: { name: true, slug: true } },
        run: { select: { prompt: { select: { category: true } } } },
      },
    });

    // Group by category + model → avg tokens
    const grouped = new Map<string, Map<string, { total: number; count: number }>>();
    for (const r of results) {
      const cat = r.run.prompt.category;
      if (!grouped.has(cat)) grouped.set(cat, new Map());
      const catMap = grouped.get(cat)!;
      const existing = catMap.get(r.model.slug) || { total: 0, count: 0 };
      existing.total += r.tokenCount || 0;
      existing.count++;
      catMap.set(r.model.slug, existing);
    }

    const distribution = Array.from(grouped.entries()).map(([category, models]) => {
      const entry: Record<string, unknown> = { category };
      for (const [slug, stats] of models) {
        entry[slug] = Math.round(stats.total / stats.count);
      }
      return entry;
    });

    res.json({ distribution });
  } catch (error) {
    next(error);
  }
});

export default router;
