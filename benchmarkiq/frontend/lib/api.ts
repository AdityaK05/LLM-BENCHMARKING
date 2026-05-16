// frontend/lib/api.ts

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// ── Types ──────────────────────────────────────

export interface Model {
  id: string;
  name: string;
  provider: "GOOGLE" | "GROQ" | "OPENROUTER";
  slug: string;
  costPerToken: number;
  isActive: boolean;
}

export interface Prompt {
  id: string;
  text: string;
  category: string;
  createdAt: string;
  _count?: { runs: number };
}

export interface BenchmarkRun {
  id: string;
  status: "PENDING" | "RUNNING" | "DONE" | "FAILED";
  createdAt: string;
  prompt: { text: string; category: string };
  _count: { results: number };
}

export interface Result {
  id: string;
  response: string | null;
  latencyMs: number | null;
  tokenCount: number | null;
  accuracyScore: number | null;
  semanticScore: number | null;
  error: string | null;
  model: { id: string; name: string; provider: string; slug: string; costPerToken: number };
}

export interface RunDetail {
  id: string;
  status: string;
  createdAt: string;
  prompt: Prompt;
  results: Result[];
}

export interface RunStatus {
  runId: string;
  status: string;
  completedCount: number;
  results: { model: string; slug: string; latencyMs: number | null; error: string | null }[];
}

export interface LeaderboardEntry {
  rank: number;
  model: { name: string; slug: string; provider: string };
  avgAccuracy: number;
  avgLatency: number;
  avgTokens: number;
  avgSemanticScore: number;
  totalRuns: number;
  compositeScore: number;
}

export interface DashboardData {
  overview: { totalRuns: number; completedRuns: number; totalPrompts: number; totalModels: number };
  recentRuns: BenchmarkRun[];
  modelStats: { modelId: string; name: string; provider: string; totalRuns: number; avgLatency: number; avgAccuracy: number; avgSemantic: number }[];
  categoryDistribution: { category: string; count: number }[];
}

// ── Fetch Wrapper ──────────────────────────────

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      body?.error?.message || `API error: ${res.status} ${res.statusText}`
    );
  }

  return res.json();
}

// ── API Methods ────────────────────────────────

export const api = {
  // Auth
  register: (data: { email: string; name: string; password: string }) =>
    fetchAPI<{ user: { id: string; email: string; name: string }; token: string }>(
      "/api/auth/register",
      { method: "POST", body: JSON.stringify(data) }
    ),

  login: (data: { email: string; password: string }) =>
    fetchAPI<{ user: { id: string; email: string; name: string }; token: string }>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify(data) }
    ),

  getMe: (token: string) =>
    fetchAPI<{ user: { id: string; email: string; name: string } }>(
      "/api/auth/me",
      {},
      token
    ),

  // Models
  getModels: () => fetchAPI<{ models: Model[] }>("/api/models"),

  seedModels: () =>
    fetchAPI<{ message: string; models: Model[] }>("/api/models/seed", { method: "POST" }),

  // Prompts
  getPrompts: (token: string) =>
    fetchAPI<{ prompts: Prompt[] }>("/api/prompts", {}, token),

  createPrompt: (data: { text: string; category: string }, token: string) =>
    fetchAPI<{ prompt: Prompt }>("/api/prompts", {
      method: "POST",
      body: JSON.stringify(data),
    }, token),

  deletePrompt: (id: string, token: string) =>
    fetchAPI<{ message: string }>(`/api/prompts/${id}`, { method: "DELETE" }, token),

  // Runs
  createRun: (data: { promptId: string; modelSlugs: string[]; temperature: number; maxTokens: number }, token: string) =>
    fetchAPI<{ run: { id: string; status: string }; modelsQueued: number }>(
      "/api/runs",
      { method: "POST", body: JSON.stringify(data) },
      token
    ),

  getRuns: (token: string, params?: { status?: string; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    const q = qs.toString();
    return fetchAPI<{ runs: BenchmarkRun[]; total: number }>(
      `/api/runs${q ? `?${q}` : ""}`,
      {},
      token
    );
  },

  getRunDetail: (id: string, token: string) =>
    fetchAPI<{ run: RunDetail }>(`/api/runs/${id}`, {}, token),

  getRunStatus: (id: string, token: string) =>
    fetchAPI<RunStatus>(`/api/runs/${id}/status`, {}, token),

  // Analytics
  getLeaderboard: (token: string, params?: { category?: string; period?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.period) qs.set("period", params.period);
    const q = qs.toString();
    return fetchAPI<{ leaderboard: LeaderboardEntry[]; updatedAt: string }>(
      `/api/analytics/leaderboard${q ? `?${q}` : ""}`,
      {},
      token
    );
  },

  getLatencyTrend: (token: string, days?: number) =>
    fetchAPI<{ trend: Record<string, unknown>[] }>(
      `/api/analytics/latency-trend${days ? `?days=${days}` : ""}`,
      {},
      token
    ),

  getTokenDistribution: (token: string) =>
    fetchAPI<{ distribution: Record<string, unknown>[] }>(
      "/api/analytics/token-distribution",
      {},
      token
    ),

  // Dashboard
  getDashboard: (token: string) =>
    fetchAPI<DashboardData>("/api/results/dashboard", {}, token),

  // Export
  getExportUrl: (runId: string, format: "csv" | "json") =>
    `${API_URL}/api/runs/${runId}/export?format=${format}`,
};
