// backend/src/routes/prompt.routes.ts
import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { z } from "zod";

const router = Router();

const createPromptSchema = z.object({
  text: z.string().min(10, "Prompt must be at least 10 characters"),
  category: z.enum(["CODING", "MATH", "REASONING", "QA", "SAFETY"]),
});

// GET /api/prompts — list all prompts
router.get("/", async (_req, res: Response, next) => {
  try {
    const { category } = _req.query;
    const where: Record<string, unknown> = {};
    if (category) where.category = category;

    const prompts = await prisma.prompt.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { runs: true } } },
    });
    res.json({ prompts });
  } catch (error) {
    next(error);
  }
});

// GET /api/prompts/:id
router.get("/:id", async (req, res: Response, next) => {
  try {
    const prompt = await prisma.prompt.findUnique({
      where: { id: req.params.id as string },
      include: {
        runs: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { id: true, status: true, createdAt: true },
        },
      },
    });
    if (!prompt) throw new AppError("Prompt not found", 404);
    res.json({ prompt });
  } catch (error) {
    next(error);
  }
});

// POST /api/prompts — create a new prompt (authenticated)
router.post("/", authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const body = createPromptSchema.parse(req.body);
    const prompt = await prisma.prompt.create({ data: body });
    res.status(201).json({ prompt });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
      return;
    }
    next(error);
  }
});

// DELETE /api/prompts/:id (authenticated)
router.delete("/:id", authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const prompt = await prisma.prompt.findUnique({ where: { id: req.params.id as string } });
    if (!prompt) throw new AppError("Prompt not found", 404);

    await prisma.prompt.delete({ where: { id: req.params.id as string } });
    res.json({ message: "Prompt deleted" });
  } catch (error) {
    next(error);
  }
});

export default router;
