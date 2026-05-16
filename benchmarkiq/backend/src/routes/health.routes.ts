// backend/src/routes/health.routes.ts
import { Router, Request, Response } from "express";

const router = Router();

// GET /api/health
router.get("/", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "benchmarkiq-api",
    version: "1.0.0",
  });
});

export default router;
