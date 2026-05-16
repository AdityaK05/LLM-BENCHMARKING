// frontend/app/dashboard/history/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/lib/session";
import { api, BenchmarkRun } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/StatusBadge";
import { History, ChevronLeft, ChevronRight, Play } from "lucide-react";

const PAGE_SIZE = 10;

const categoryEmoji: Record<string, string> = {
  CODING: "💻",
  MATH: "🔢",
  REASONING: "🧠",
  QA: "📚",
  SAFETY: "🛡️",
};

export default function HistoryPage() {
  const router = useRouter();
  const { accessToken, isLoading: authLoading } = useAuthSession();
  const [runs, setRuns] = useState<BenchmarkRun[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) {
      if (!authLoading) setLoading(false);
      return;
    }
    fetchRuns();
  }, [accessToken, page]);

  const fetchRuns = async () => {
    setLoading(true);
    try {
      const res = await api.getRuns(accessToken!, {
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      setRuns(res.runs);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load runs");
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">Benchmark History</h1>

      {error && (
        <div className="p-4 bg-accent-rose-muted border border-accent-rose/30 rounded-xl text-accent-rose text-sm">
          {error}
        </div>
      )}

      {!loading && runs.length === 0 && page === 0 ? (
        <EmptyState
          icon={<History className="w-8 h-8 text-muted" />}
          title="No benchmarks yet"
          description="Run your first benchmark to see results here."
          actionLabel="Run your first one →"
          actionHref="/dashboard/run"
        />
      ) : (
        <>
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface">
                    <th className="text-left py-3 px-4 text-muted font-medium">Date</th>
                    <th className="text-left py-3 px-4 text-muted font-medium">Prompt</th>
                    <th className="text-left py-3 px-4 text-muted font-medium">Category</th>
                    <th className="text-right py-3 px-4 text-muted font-medium">Models</th>
                    <th className="text-left py-3 px-4 text-muted font-medium">Status</th>
                    <th className="text-right py-3 px-4 text-muted font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td colSpan={6} className="py-3 px-4">
                            <div className="skeleton h-8 rounded-lg" />
                          </td>
                        </tr>
                      ))
                    : runs.map((run) => (
                        <tr
                          key={run.id}
                          className="border-b border-border/50 hover:bg-surface transition-colors cursor-pointer"
                          onClick={() => router.push(`/dashboard/results/${run.id}`)}
                        >
                          <td className="py-3 px-4 text-xs text-muted whitespace-nowrap">
                            {new Date(run.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <p className="truncate text-sm">{run.prompt.text}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="flex items-center gap-1.5 text-xs">
                              {categoryEmoji[run.prompt.category] || "📋"}
                              {run.prompt.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs">
                            {run._count.results}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={run.status} />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button className="text-accent-indigo hover:text-accent-indigo-hover text-xs font-medium cursor-pointer">
                              View →
                            </button>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  className="p-2 rounded-lg bg-card border border-border text-muted hover:text-foreground disabled:opacity-30 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-muted font-mono">
                  {page + 1} / {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                  disabled={page >= totalPages - 1}
                  className="p-2 rounded-lg bg-card border border-border text-muted hover:text-foreground disabled:opacity-30 transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
