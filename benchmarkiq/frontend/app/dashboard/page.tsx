// frontend/app/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/lib/session";
import { api, DashboardData } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { StatusBadge } from "@/components/StatusBadge";
import { Activity, CheckCircle2, FileText, Cpu, Zap, Clock, Star } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { accessToken, userName, isLoading: authLoading } = useAuthSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return;
    api.getDashboard(accessToken)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [accessToken]);

  if (authLoading || loading) {
    return (
      <div className="space-y-8">
        <div className="skeleton h-10 w-64 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton h-64 rounded-xl" />
          <div className="skeleton h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-accent-rose-muted border border-accent-rose/30 rounded-xl text-accent-rose text-sm">
        {error}
      </div>
    );
  }

  const stats = data?.overview || { totalRuns: 0, completedRuns: 0, totalPrompts: 0, totalModels: 0 };

  // Quick insights from model stats
  const fastestModel = data?.modelStats?.length
    ? [...data.modelStats].sort((a, b) => a.avgLatency - b.avgLatency)[0]
    : null;
  const bestModel = data?.modelStats?.length
    ? [...data.modelStats].sort((a, b) => b.avgAccuracy - a.avgAccuracy)[0]
    : null;

  const statCards = [
    { label: "Total Runs", value: stats.totalRuns, icon: Activity, color: "accent-indigo" },
    { label: "Completed", value: stats.completedRuns, icon: CheckCircle2, color: "accent-emerald" },
    { label: "Prompts", value: stats.totalPrompts, icon: FileText, color: "accent-amber" },
    { label: "Models", value: stats.totalModels, icon: Cpu, color: "accent-cyan" },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted mt-1">Welcome back, {userName} 👋</p>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-card border border-border rounded-xl p-5 hover:border-border-hover transition-all animate-fade-in opacity-0"
              style={{ animationDelay: `${i * 80}ms`, animationFillMode: "forwards" }}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted">{stat.label}</p>
                  <p className="text-3xl font-bold tracking-tight font-mono">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg bg-${stat.color}-muted`}>
                  <Icon className={`w-5 h-5 text-${stat.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Quick Insights ── */}
      {(fastestModel || bestModel) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fastestModel && (
            <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-accent-cyan-muted">
                <Clock className="w-5 h-5 text-accent-cyan" />
              </div>
              <div>
                <p className="text-xs text-muted">Fastest Model</p>
                <p className="font-semibold">{fastestModel.name}</p>
                <p className="text-xs text-muted font-mono">{fastestModel.avgLatency}ms avg</p>
              </div>
            </div>
          )}
          {bestModel && (
            <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
              <div className="p-3 rounded-lg bg-accent-amber-muted">
                <Star className="w-5 h-5 text-accent-amber" />
              </div>
              <div>
                <p className="text-xs text-muted">Most Accurate</p>
                <p className="font-semibold">{bestModel.name}</p>
                <p className="text-xs text-muted font-mono">{bestModel.avgAccuracy} avg score</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Recent Runs ── */}
      <div className="bg-card border border-border rounded-xl">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold">Recent Runs</h3>
          <button
            onClick={() => router.push("/dashboard/history")}
            className="text-xs text-accent-indigo hover:text-accent-indigo-hover transition-colors cursor-pointer"
          >
            View All →
          </button>
        </div>
        {data?.recentRuns && data.recentRuns.length > 0 ? (
          <div className="divide-y divide-border/50">
            {data.recentRuns.map((run) => (
              <button
                key={run.id}
                onClick={() => router.push(`/dashboard/results/${run.id}`)}
                className="w-full flex items-center gap-4 p-4 hover:bg-surface transition-all text-left cursor-pointer"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{run.prompt.text}</p>
                  <p className="text-xs text-muted mt-0.5">
                    {run.prompt.category} · {run._count?.results || 0} models
                  </p>
                </div>
                <StatusBadge status={run.status} />
              </button>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <p className="text-sm text-muted mb-3">No runs yet</p>
            <button
              onClick={() => router.push("/dashboard/run")}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-accent-indigo hover:bg-accent-indigo-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              Run your first benchmark
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
