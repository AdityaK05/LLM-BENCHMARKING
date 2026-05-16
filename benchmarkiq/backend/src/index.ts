// backend/src/index.ts
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRouter from "./routes/index";
import { setQueue } from "./routes/run.routes";
import { errorHandler } from "./middleware/errorHandler";
import { createBenchmarkQueue, startBenchmarkWorker } from "./queues/benchmarkQueue";

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || "4000", 10);

// ── Middleware ──
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      process.env.FRONTEND_URL || "",
    ].filter(Boolean),
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "10mb" }));

// ── Routes ──
app.use("/api", apiRouter);

// ── 404 ──
app.use((_req, res) => {
  res.status(404).json({ error: { message: "Route not found" } });
});

// ── Error handler (must be last) ──
app.use(errorHandler);

// ── Start ──
async function main() {
  // Initialize queue (optional — works without Redis)
  try {
    const queue = createBenchmarkQueue();
    setQueue(queue);
    if (queue) startBenchmarkWorker();
  } catch {
    // Queue init failed — runs will execute synchronously
  }

  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════╗
║         🚀 BenchmarkIQ API Server           ║
║  Port:     ${String(PORT).padEnd(33)}║
║  Env:      ${(process.env.NODE_ENV || "development").padEnd(33)}║
║  Health:   http://localhost:${PORT}/api/health   ║
╚══════════════════════════════════════════════╝
    `);
  });
}

main().catch(console.error);

export default app;
