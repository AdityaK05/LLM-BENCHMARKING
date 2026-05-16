// backend/src/routes/export.routes.ts
import { Router, Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { format } from "fast-csv";

const router = Router();

// GET /api/runs/:id/export?format=csv|json
router.get("/:id/export", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const fmt = (req.query.format as string) || "json";

    const run = await prisma.benchmarkRun.findFirst({
      where: { id: req.params.id as string, userId: req.userId },
      include: {
        prompt: true,
        results: {
          include: { model: { select: { name: true, provider: true, slug: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!run) throw new AppError("Run not found", 404);

    if (fmt === "csv") {
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="benchmarkiq-${run.id}.csv"`
      );

      const csvStream = format({ headers: true });
      csvStream.pipe(res);

      for (const r of run.results) {
        csvStream.write({
          Model: r.model.name,
          Provider: r.model.provider,
          Response: (r.response || "").substring(0, 500),
          "Latency(ms)": r.latencyMs || "",
          Tokens: r.tokenCount || "",
          AccuracyScore: r.accuracyScore || "",
          SemanticScore: r.semanticScore || "",
          Error: r.error || "",
        });
      }

      csvStream.end();
    } else {
      res.json({
        run: {
          id: run.id,
          status: run.status,
          createdAt: run.createdAt,
          prompt: run.prompt,
          results: run.results,
        },
      });
    }
  } catch (error) {
    next(error);
  }
});

// GET /api/runs/:id/stream — Server-Sent Events
router.get("/:id/stream", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const run = await prisma.benchmarkRun.findFirst({
      where: { id: req.params.id as string, userId: req.userId },
    });
    if (!run) throw new AppError("Run not found", 404);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // Poll DB every 1s and send new results as SSE events
    let lastCount = 0;
    const interval = setInterval(async () => {
      try {
        const currentRun = await prisma.benchmarkRun.findUnique({
          where: { id: run.id },
          select: { status: true },
        });

        const results = await prisma.result.findMany({
          where: { runId: run.id },
          include: { model: { select: { name: true, slug: true } } },
          orderBy: { createdAt: "asc" },
        });

        if (results.length > lastCount) {
          // Send new results
          for (let i = lastCount; i < results.length; i++) {
            const r = results[i];
            res.write(
              `data: ${JSON.stringify({
                type: "result",
                modelSlug: r.model.slug,
                modelName: r.model.name,
                status: r.error ? "error" : "success",
                latencyMs: r.latencyMs,
                error: r.error,
              })}\n\n`
            );
          }
          lastCount = results.length;
        }

        if (currentRun?.status === "DONE" || currentRun?.status === "FAILED") {
          res.write(
            `data: ${JSON.stringify({ type: "complete", status: currentRun.status })}\n\n`
          );
          clearInterval(interval);
          res.end();
        }
      } catch {
        clearInterval(interval);
        res.end();
      }
    }, 1000);

    // Cleanup on client disconnect
    req.on("close", () => {
      clearInterval(interval);
    });
  } catch (error) {
    next(error);
  }
});

export default router;
