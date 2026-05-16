// frontend/app/dashboard/analytics/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useAuthSession } from "@/lib/session";
import { api, LeaderboardEntry } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/empty-state";
import { ModelBadge } from "@/components/ModelBadge";
import { BarChart3, ArrowUpDown } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";

const MODEL_COLORS: Record<string, string> = {
  "gemini-flash": "#06b6d4",
  "groq-llama3": "#f59e0b",
  "deepseek-chat": "#f43f5e",
  "mixtral-8x7b": "#a855f7",
};

type SortKey = "compositeScore" | "avgAccuracy" | "avgLatency" | "avgTokens" | "totalRuns";

export default function AnalyticsPage() {
  const { accessToken, isLoading: authLoading } = useAuthSession();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [latencyTrend, setLatencyTrend] = useState<Record<string, unknown>[]>([]);
  const [tokenDist, setTokenDist] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("compositeScore");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      if (!authLoading) setLoading(false);
      return;
    }

    Promise.all([
      api.getLeaderboard(accessToken),
      api.getLatencyTrend(accessToken, 14),
      api.getTokenDistribution(accessToken),
    ])
      .then(([lb, lt, td]) => {
        setLeaderboard(lb.leaderboard);
        setLatencyTrend(lt.trend);
        setTokenDist(td.distribution);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load analytics"))
      .finally(() => setLoading(false));
  }, [accessToken]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoadingSpinner size="lg" />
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

  if (leaderboard.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-8">Analytics</h1>
        <EmptyState
          icon={<BarChart3 className="w-8 h-8 text-muted" />}
          title="No analytics data yet"
          description="Run some benchmarks to see analytics and trends here."
          actionLabel="Start a Benchmark"
          actionHref="/dashboard/run"
        />
      </div>
    );
  }

  // Accuracy bar chart data
  const accuracyData = leaderboard.map((e) => ({
    name: e.model.name,
    accuracy: e.avgAccuracy,
    fill: MODEL_COLORS[e.model.slug] || "#6366f1",
  }));

  // Latency trend — extract model slugs from trend data
  const trendModelSlugs = latencyTrend.length > 0
    ? Object.keys(latencyTrend[0]).filter((k) => k !== "date")
    : [];

  // Sorted leaderboard
  const sorted = [...leaderboard].sort((a, b) => {
    const va = a[sortKey as keyof LeaderboardEntry] as number;
    const vb = b[sortKey as keyof LeaderboardEntry] as number;
    return sortAsc ? va - vb : vb - va;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const tooltipStyle = {
    contentStyle: {
      background: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: "0.5rem",
      fontSize: "0.75rem",
      color: "var(--foreground)",
    },
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <h1 className="text-2xl font-bold">Analytics</h1>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1 — Accuracy Comparison (BarChart) */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-sm font-semibold mb-4">Accuracy Comparison</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={accuracyData} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--muted)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  angle={-20}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  stroke="var(--muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="accuracy" radius={[6, 6, 0, 0]} name="Avg Accuracy">
                  {accuracyData.map((entry, i) => (
                    <rect key={i} fill={entry.fill} />
                  ))}
                </Bar>
                <defs>
                  <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2 — Latency Over Time (LineChart) */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-sm font-semibold mb-4">Latency Trend (14 days)</h3>
          <div className="h-72">
            {latencyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latencyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--muted)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  {trendModelSlugs.map((slug) => (
                    <Line
                      key={slug}
                      type="monotone"
                      dataKey={slug}
                      stroke={MODEL_COLORS[slug] || "#6366f1"}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      name={slug}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted text-sm">
                No trend data yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chart 3 — Token Usage Distribution (RadarChart) */}
      {tokenDist.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-sm font-semibold mb-4">Token Usage by Category</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={tokenDist}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="category" tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <PolarRadiusAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
                {Object.keys(tokenDist[0] || {})
                  .filter((k) => k !== "category")
                  .map((slug) => (
                    <Radar
                      key={slug}
                      name={slug}
                      dataKey={slug}
                      stroke={MODEL_COLORS[slug] || "#6366f1"}
                      fill={MODEL_COLORS[slug] || "#6366f1"}
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  ))}
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Tooltip {...tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Leaderboard Table ── */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-6 border-b border-border">
          <h3 className="text-sm font-semibold">Leaderboard</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="text-left py-3 px-4 text-muted font-medium">#</th>
                <th className="text-left py-3 px-4 text-muted font-medium">Model</th>
                {[
                  { key: "compositeScore", label: "Score" },
                  { key: "avgAccuracy", label: "Accuracy" },
                  { key: "avgLatency", label: "Latency" },
                  { key: "avgTokens", label: "Tokens" },
                  { key: "totalRuns", label: "Runs" },
                ].map((col) => (
                  <th
                    key={col.key}
                    className="text-right py-3 px-4 text-muted font-medium cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort(col.key as SortKey)}
                  >
                    <span className="flex items-center justify-end gap-1">
                      {col.label}
                      {sortKey === col.key && (
                        <ArrowUpDown className="w-3 h-3" />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((entry, i) => (
                <tr
                  key={entry.model.slug}
                  className={`border-b border-border/50 hover:bg-surface transition-colors ${i === 0 ? "bg-accent-amber-muted/30" : ""}`}
                >
                  <td className="py-3 px-4 font-mono">
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <ModelBadge name={entry.model.name} provider={entry.model.provider} />
                      {i === 0 && (
                        <span className="px-1.5 py-0.5 bg-accent-amber-muted text-accent-amber text-[10px] font-semibold rounded">
                          BEST
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-accent-indigo">
                    {entry.compositeScore}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{entry.avgAccuracy}</td>
                  <td className="py-3 px-4 text-right font-mono">{entry.avgLatency}ms</td>
                  <td className="py-3 px-4 text-right font-mono">{entry.avgTokens}</td>
                  <td className="py-3 px-4 text-right font-mono">{entry.totalRuns}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
