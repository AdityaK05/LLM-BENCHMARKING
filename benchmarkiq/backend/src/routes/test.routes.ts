// backend/src/routes/test.routes.ts
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { registry } from "../services/llm/registry";
import { AppError } from "../middleware/errorHandler";

const router = Router();

const generateSchema = z.object({
  modelSlug: z.string().min(1),
  prompt: z.string().min(1),
  temperature: z.number().min(0).max(1).default(0.7),
  maxTokens: z.number().int().min(10).max(4096).default(512),
  systemPrompt: z.string().optional(),
});

// POST /api/test/generate — for testing only, no DB writes
router.post("/generate", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = generateSchema.parse(req.body);

    const adapter = registry.getAdapter(body.modelSlug);
    if (!adapter) {
      throw new AppError(
        `Model "${body.modelSlug}" not found. Available: ${registry
          .listAdapters()
          .map((a) => a.slug)
          .join(", ")}`,
        404
      );
    }

    const result = await adapter.generate({
      prompt: body.prompt,
      temperature: body.temperature,
      maxTokens: body.maxTokens,
      systemPrompt: body.systemPrompt,
    });

    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
      return;
    }
    next(error);
  }
});

// GET /api/test/adapters — list available adapters
router.get("/adapters", (_req: Request, res: Response) => {
  res.json({ adapters: registry.listAdapters() });
});

export default router;
