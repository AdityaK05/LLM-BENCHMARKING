// backend/src/routes/index.ts
import { Router } from "express";
import healthRoutes from "./health.routes";
import authRoutes from "./auth.routes";
import modelRoutes from "./model.routes";
import promptRoutes from "./prompt.routes";
import runRoutes from "./run.routes";
import resultRoutes from "./result.routes";
import analyticsRoutes from "./analytics.routes";
import testRoutes from "./test.routes";
import exportRoutes from "./export.routes";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/models", modelRoutes);
router.use("/prompts", promptRoutes);
router.use("/runs", runRoutes);
router.use("/runs", exportRoutes);    // mounts /api/runs/:id/export and /api/runs/:id/stream
router.use("/results", resultRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/test", testRoutes);

export default router;
