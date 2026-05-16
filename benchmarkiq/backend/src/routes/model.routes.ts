// backend/src/routes/model.routes.ts
import { Router, Request, Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { z } from "zod";

const router = Router();

const DEFAULT_MODELS = [
  { name: "Gemini 1.5 Flash", provider: "GOOGLE" as const, slug: "gemini-flash", costPerToken: 0 },
  { name: "Llama 3 8B (Groq)", provider: "GROQ" as const, slug: "groq-llama3", costPerToken: 0 },
  { name: "DeepSeek Chat", provider: "OPENROUTER" as const, slug: "deepseek-chat", costPerToken: 0.00000014 },
  { name: "Mixtral 8x7B", provider: "OPENROUTER" as const, slug: "mixtral-8x7b", costPerToken: 0.00000024 },
];

const createModelSchema = z.object({
  name: z.string().min(1),
  provider: z.enum(["GOOGLE", "GROQ", "OPENROUTER"]),
  slug: z.string().min(1),
  costPerToken: z.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

// GET /api/models — list all active models (auto-seeds if empty)
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    let models = await prisma.model.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });

    // Auto-seed if empty
    if (models.length === 0) {
      for (const m of DEFAULT_MODELS) {
        await prisma.model.upsert({
          where: { slug: m.slug },
          update: m,
          create: m,
        });
      }
      models = await prisma.model.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
    }

    res.json({ models });
  } catch (error) {
    next(error);
  }
});

// GET /api/models/:id
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const model = await prisma.model.findUnique({ where: { id: req.params.id as string } });
    if (!model) throw new AppError("Model not found", 404);
    res.json({ model });
  } catch (error) {
    next(error);
  }
});

// POST /api/models/seed — insert/update default models
router.post("/seed", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const results = [];
    for (const m of DEFAULT_MODELS) {
      const model = await prisma.model.upsert({
        where: { slug: m.slug },
        update: m,
        create: m,
      });
      results.push(model);
    }
    res.json({ message: `Seeded ${results.length} models`, models: results });
  } catch (error) {
    next(error);
  }
});

// POST /api/models — create a model (authenticated)
router.post("/", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = createModelSchema.parse(req.body);
    const existing = await prisma.model.findUnique({ where: { name: body.name } });
    if (existing) throw new AppError("Model with this name already exists", 409);
    const model = await prisma.model.create({ data: body });
    res.status(201).json({ model });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
      return;
    }
    next(error);
  }
});

// PATCH /api/models/:id — toggle active
router.patch("/:id", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const model = await prisma.model.update({
      where: { id: req.params.id as string },
      data: { isActive: req.body.isActive },
    });
    res.json({ model });
  } catch (error) {
    next(error);
  }
});

export default router;
