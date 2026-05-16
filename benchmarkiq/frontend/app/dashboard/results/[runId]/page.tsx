// frontend/app/dashboard/results/[runId]/page.tsx
"use client";

import { useEffect, useState, use } from "react";
import { useAuthSession } from "@/lib/session";
import { api, RunDetail, Result } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { StatusBadge } from "@/components/StatusBadge";
import { ModelBadge } from "@/components/ModelBadge";
import { MetricPill } from "@/components/MetricPill";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Trophy, Download, Clock, Hash, Star, AlertTriangle, ChevronDown } from "lucide-react";

export default function ResultsPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = use(params);
  const { accessToken, isLoading: authLoading } = useAuthSession();
  const [run, setRun] = useState<RunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;

    const poll = async () => {
      try {
        const res = await api.getRunDetail(runId, accessToken);
        if (cancelled) return;
        setRun(res.run);
        setLoading(false);

        // Poll while PENDING or RUNNING
        if (res.run.status === "PENDING" || res.run.status === "RUNNING") {
          setTimeout(poll, 2000);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load run");
          setLoading(false);
        }
      }
    };

    poll();
    return () => { cancelled = true; };
  }, [runId, accessToken]);

  if (authLoading || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-muted text-sm">Loading benchmark...</p>
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="p-4 bg-accent-rose-muted border border-accent-rose/30 rounded-xl text-accent-rose text-sm">
        {error || "Run not found"}
      </div>
    );
  }

  const successResults = run.results.filter((r) => !r.error);
  const errorResults = run.results.filter((r) => r.error);
  const isRunning = run.status === "PENDING" || run.status === "RUNNING";

  // Determine best/worst for each metric
  const bestLatency = successResults.length > 0
    ? Math.min(...successResults.filter((r) => r.latencyMs).map((r) => r.latencyMs!))
    : 0;
  const worstLatency = successResults.length > 0
    ? Math.max(...successResults.filter((r) => r.latencyMs).map((r) => r.latencyMs!))
    : 0;
  const bestAccuracy = successResults.length > 0
    ? Math.max(...successResults.filter((r) => r.accuracyScore != null).map((r) => r.accuracyScore!))
    : 0;
  const worstAccuracy = successResults.length > 0
    ? Math.min(...successResults.filter((r) => r.accuracyScore != null).map((r) => r.accuracyScore!))
    : 0;

  // Winner = highest composite = avg(accuracy, semantic)
  const winner = successResults.length > 0
    ? [...successResults].sort((a, b) => {
        const scoreA = ((a.accuracyScore || 0) + (a.semanticScore || 0)) / 2;
        const scoreB = ((b.accuracyScore || 0) + (b.semanticScore || 0)) / 2;
        return scoreB - scoreA;
      })[0]
    : null;

  const getMetricVariant = (val: number | null, best: number, worst: number, higherIsBetter = true): "best" | "worst" | "default" => {
    if (val == null || successResults.length < 2) return "default";
    if (higherIsBetter) {
      if (val === best) return "best";
      if (val === worst) return "worst";
    } else {
      if (val === best) return "best";
      if (val === worst) return "worst";
    }
    return "default";
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* ── Run Header ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-bold">Benchmark Results</h1>
            <StatusBadge status={run.status} />
          </div>
          <p className="text-muted text-sm">
            {new Date(run.createdAt).toLocaleString()} · {run.prompt.category}
          </p>
        </div>
        {run.status === "DONE" && (
          <div className="flex gap-2">
            <a
              href={api.getExportUrl(run.id, "csv")}
              className="flex items-center gap-1.5 px-3 py-2 bg-card border border-border rounded-lg text-xs text-muted hover:text-foreground transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </a>
            <a
              href={api.getExportUrl(run.id, "json")}
              className="flex items-center gap-1.5 px-3 py-2 bg-card border border-border rounded-lg text-xs text-muted hover:text-foreground transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </a>
          </div>
        )}
      </div>

      {/* ── Prompt ── */}
      <div className="bg-card border border-border rounded-xl p-5">
        <p className="text-xs text-muted mb-2">Prompt</p>
        <p className="text-sm leading-relaxed">{run.prompt.text}</p>
      </div>

      {/* ── Progress bar ── */}
      {isRunning && (
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium">Running benchmark...</p>
            <p className="text-xs text-muted font-mono">
              {run.results.length} completed
            </p>
          </div>
          <div className="h-2 bg-surface rounded-full overflow-hidden">
            <div
              className="h-full bg-accent-indigo rounded-full transition-all duration-500 animate-pulse"
              style={{ width: `${Math.max(10, (run.results.length / 4) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* ── Winner Banner ── */}
      {winner && run.status === "DONE" && (
        <div className="bg-gradient-to-r from-accent-amber-muted to-accent-emerald-muted border border-accent-amber/20 rounded-xl p-5 flex items-center gap-4">
          <Trophy className="w-8 h-8 text-accent-amber" />
          <div>
            <p className="text-sm font-semibold">
              🏆 Best Overall: {winner.model.name}
            </p>
            <p className="text-xs text-muted">
              Score: {(((winner.accuracyScore || 0) + (winner.semanticScore || 0)) / 2).toFixed(1)} ·
              Latency: {winner.latencyMs}ms ·
              Tokens: {winner.tokenCount}
            </p>
          </div>
        </div>
      )}

      {/* ── Results Grid ── */}
      {successResults.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {successResults.map((result, i) => (
            <div
              key={result.id}
              className="bg-card border border-border rounded-xl p-5 hover:border-border-hover transition-all animate-fade-in opacity-0"
              style={{ animationDelay: `${i * 100}ms`, animationFillMode: "forwards" }}
            >
              {/* Model header */}
              <div className="flex items-center justify-between mb-4">
                <ModelBadge name={result.model.name} provider={result.model.provider} />
                {result === winner && <span className="text-lg">🥇</span>}
              </div>

              {/* Metrics */}
              <div className="flex flex-wrap gap-2 mb-4">
                <MetricPill
                  label="Latency"
                  value={`${result.latencyMs}ms`}
                  variant={getMetricVariant(result.latencyMs, bestLatency, worstLatency, false)}
                />
                <MetricPill
                  label="Tokens"
                  value={result.tokenCount || "—"}
                />
                <MetricPill
                  label="Score"
                  value={result.accuracyScore?.toFixed(0) || "—"}
                  variant={getMetricVariant(result.accuracyScore, bestAccuracy, worstAccuracy)}
                />
              </div>

              {/* Response (truncated, expandable) */}
              {result.response && (
                <div>
                  <div className={`overflow-hidden transition-all ${expandedId === result.id ? "" : "max-h-[150px] relative"}`}>
                    <MarkdownRenderer content={result.response} />
                    {expandedId !== result.id && (
                      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-card to-transparent" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expandedId === result.id ? null : result.id)}
                    className="flex items-center gap-1 mt-2 text-xs text-accent-indigo hover:text-accent-indigo-hover transition-colors cursor-pointer"
                  >
                    <ChevronDown className={`w-3 h-3 transition-transform ${expandedId === result.id ? "rotate-180" : ""}`} />
                    {expandedId === result.id ? "Show less" : "Show more"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Errors ── */}
      {errorResults.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-accent-rose flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Failed Models ({errorResults.length})
          </h3>
          {errorResults.map((r) => (
            <div key={r.id} className="bg-card border border-accent-rose/20 rounded-lg p-4 flex items-start gap-3">
              <ModelBadge name={r.model.name} provider={r.model.provider} />
              <span className="text-xs text-accent-rose">{r.error}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
