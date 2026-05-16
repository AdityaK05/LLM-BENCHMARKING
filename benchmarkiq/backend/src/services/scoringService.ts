// backend/src/services/scoringService.ts
import prisma from "../lib/prisma";
import { createLogger } from "./llm/logger";

const log = createLogger("scoring-service");

/**
 * Scores all results for a benchmark run.
 * Called automatically when a benchmark job completes.
 *
 * Three scoring methods:
 * 1. Latency Score (0-100): lower latency = higher score
 * 2. Token Efficiency (0-100): fewer tokens relative to best = higher
 * 3. Semantic Similarity (0-100): cosine similarity of response embeddings vs consensus
 */
export async function scoreRun(runId: string) {
  log.info(`Scoring run ${runId}`);

  const results = await prisma.result.findMany({
    where: { runId, error: null },
    include: { model: true },
  });

  if (results.length === 0) {
    log.warn(`No successful results to score for run ${runId}`);
    return [];
  }

  // ── 1. Latency Scores ──
  const latencyScores = results.map((r) => ({
    id: r.id,
    score: Math.max(0, Math.round(100 - (r.latencyMs || 0) / 100)),
  }));

  // ── 2. Token Efficiency Scores ──
  const tokenCounts = results.map((r) => r.tokenCount || 0).filter((t) => t > 0);
  const bestTokens = tokenCounts.length > 0 ? Math.min(...tokenCounts) : 1;

  const tokenScores = results.map((r) => ({
    id: r.id,
    score:
      r.tokenCount && r.tokenCount > 0
        ? Math.round((bestTokens / r.tokenCount) * 100)
        : 50,
  }));

  // ── 3. Semantic Similarity Scores ──
  // Simplified: cosine similarity using basic TF-IDF-like word vectors
  // (avoids heavy @xenova/transformers download in non-GPU environments)
  const responses = results.map((r) => r.response || "");
  const semanticScores = computeSemanticScores(responses).map((score, i) => ({
    id: results[i].id,
    score,
  }));

  // ── Update DB ──
  for (let i = 0; i < results.length; i++) {
    const accuracy = latencyScores[i].score; // latency-based accuracy proxy
    const semantic = semanticScores[i].score;

    await prisma.result.update({
      where: { id: results[i].id },
      data: {
        accuracyScore: accuracy,
        semanticScore: semantic,
      },
    });
  }

  log.info(`Scored ${results.length} results for run ${runId}`);
  return results.map((r, i) => ({
    modelName: r.model.name,
    accuracyScore: latencyScores[i].score,
    semanticScore: semanticScores[i].score,
    tokenEfficiency: tokenScores[i].score,
  }));
}

/**
 * Compute semantic similarity scores using word-overlap cosine similarity.
 * Each response is scored against the "consensus" (average of all responses).
 * Returns array of scores 0-100.
 */
function computeSemanticScores(responses: string[]): number[] {
  if (responses.length <= 1) return responses.map(() => 100);

  // Build vocabulary
  const allWords = new Set<string>();
  const docVectors: number[][] = [];

  const tokenize = (text: string): string[] =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2);

  for (const resp of responses) {
    const words = tokenize(resp);
    words.forEach((w) => allWords.add(w));
  }

  const vocab = Array.from(allWords);

  // Build TF vectors
  for (const resp of responses) {
    const words = tokenize(resp);
    const vec = vocab.map((word) => words.filter((w) => w === word).length);
    docVectors.push(vec);
  }

  // Compute consensus vector (average)
  const consensus = vocab.map((_, vi) => {
    const sum = docVectors.reduce((acc, vec) => acc + vec[vi], 0);
    return sum / docVectors.length;
  });

  // Cosine similarity of each doc vs consensus
  const scores = docVectors.map((vec) => {
    const dotProduct = vec.reduce((sum, v, i) => sum + v * consensus[i], 0);
    const magA = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
    const magB = Math.sqrt(consensus.reduce((sum, v) => sum + v * v, 0));
    if (magA === 0 || magB === 0) return 50;
    const similarity = dotProduct / (magA * magB);
    return Math.round(similarity * 100);
  });

  return scores;
}
