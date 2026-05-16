// frontend/app/dashboard/run/page.tsx
"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/lib/session";
import { api, Model } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { ModelBadge } from "@/components/ModelBadge";
import { Play, CheckCircle2, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";

const CATEGORIES = ["CODING", "MATH", "REASONING", "QA", "SAFETY"];

function RunPageContent() {
  const router = useRouter();
  const { accessToken, isLoading } = useAuthSession();
  const [models, setModels] = useState<Model[]>([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const searchParams = useSearchParams();
  
  // Form state
  const [prompt, setPrompt] = useState(searchParams.get("prompt") || "");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [category, setCategory] = useState(searchParams.get("category") || "REASONING");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(512);

  // Templates state
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateCategory, setTemplateCategory] = useState("ALL");

  useEffect(() => {
    api.getModels().then((res) => {
      setModels(res.models);
      setSelectedSlugs(res.models.map((m) => m.slug)); // select all by default
    }).catch(() => setError("Failed to load models"))
      .finally(() => setLoadingModels(false));
  }, []);

  const toggleModel = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const loadTemplates = async () => {
    setShowTemplates(true);
    if (templates.length > 0 || !accessToken) return;
    setLoadingTemplates(true);
    try {
      const res = await api.getPrompts(accessToken);
      setTemplates(res.prompts);
    } catch (err) {
      console.error("Failed to load templates", err);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const selectTemplate = (text: string, cat: string) => {
    setPrompt(text);
    setCategory(cat);
    setShowTemplates(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      setError("Session expired or invalid. Please sign out and log back in.");
      return;
    }
    if (prompt.length < 10) { setError("Prompt must be at least 10 characters"); return; }
    if (selectedSlugs.length === 0) { setError("Select at least one model"); return; }

    setSubmitting(true);
    setError("");

    try {
      // Create prompt first
      const promptRes = await api.createPrompt({ text: prompt, category }, accessToken);

      // Create run
      const runRes = await api.createRun(
        { promptId: promptRes.prompt.id, modelSlugs: selectedSlugs, temperature, maxTokens },
        accessToken
      );

      router.push(`/dashboard/results/${runRes.run.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start benchmark");
      setSubmitting(false);
    }
  };

  if (isLoading || loadingModels) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold mb-1">New Benchmark Run</h1>
      <p className="text-muted text-sm mb-8">
        Test LLMs against your prompt and compare results
      </p>

      {error && (
        <div className="mb-6 p-3 bg-accent-rose-muted border border-accent-rose/30 rounded-lg text-sm text-accent-rose">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* ── 1. Prompt ── */}
        <div className="bg-card border border-border rounded-xl p-6 relative">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium">Test Prompt</label>
            <button
              type="button"
              onClick={loadTemplates}
              className="text-xs text-accent-indigo hover:text-accent-indigo-hover flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Use Template
            </button>
          </div>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value.slice(0, 2000))}
            required
            rows={5}
            className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo focus:border-transparent transition-all resize-none placeholder:text-muted-foreground"
            placeholder="Ask a reasoning question, coding problem..."
          />
          <p className="text-xs text-muted mt-1.5 text-right">
            <span className={prompt.length > 1800 ? "text-accent-rose" : ""}>{prompt.length}</span>/2000
          </p>
        </div>

        {/* ── 2. Model Selector ── */}
        <div className="bg-card border border-border rounded-xl p-6">
          <label className="block text-sm font-medium mb-3">
            Models <span className="text-muted">({selectedSlugs.length} selected)</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {models.map((model) => {
              const isSelected = selectedSlugs.includes(model.slug);
              return (
                <button
                  key={model.slug}
                  type="button"
                  onClick={() => toggleModel(model.slug)}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all text-left cursor-pointer ${
                    isSelected
                      ? "border-accent-indigo bg-accent-indigo-muted"
                      : "border-border hover:border-border-hover hover:bg-surface"
                  }`}
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium">{model.name}</p>
                    <ModelBadge name={model.provider} provider={model.provider} />
                  </div>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-accent-indigo" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 3. Category ── */}
        <div className="bg-card border border-border rounded-xl p-6">
          <label className="block text-sm font-medium mb-2">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo transition-all cursor-pointer appearance-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* ── 4. Temperature Slider ── */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium">Temperature</label>
            <span className="text-sm font-mono text-accent-indigo">{temperature.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full h-2 bg-surface rounded-full appearance-none cursor-pointer accent-accent-indigo"
          />
          <div className="flex justify-between text-xs text-muted mt-1">
            <span>Precise (0.0)</span>
            <span>Creative (1.0)</span>
          </div>
        </div>

        {/* ── 5. Max Tokens ── */}
        <div className="bg-card border border-border rounded-xl p-6">
          <label className="block text-sm font-medium mb-2">Max Tokens</label>
          <input
            type="number"
            min={50}
            max={2000}
            value={maxTokens}
            onChange={(e) => setMaxTokens(parseInt(e.target.value, 10) || 512)}
            className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent-indigo transition-all"
          />
        </div>

        {/* ── 6. Submit ── */}
        <button
          type="submit"
          disabled={submitting || prompt.length < 10 || selectedSlugs.length === 0}
          className="w-full py-4 bg-accent-indigo hover:bg-accent-indigo-hover disabled:opacity-50 text-white font-medium rounded-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-accent-indigo/20"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Launching...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Run Benchmark →
            </>
          )}
        </button>
      </form>

      {/* ── Templates Modal ── */}
      {showTemplates && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-border w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold">Prompt Templates</h2>
              <button onClick={() => setShowTemplates(false)} className="text-muted hover:text-foreground cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-border bg-surface flex gap-2 overflow-x-auto">
              {["ALL", ...CATEGORIES].map(c => (
                <button
                  key={c}
                  onClick={() => setTemplateCategory(c)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    templateCategory === c ? "bg-accent-indigo text-white" : "bg-card text-muted hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              {loadingTemplates ? (
                <div className="py-12 flex justify-center"><LoadingSpinner /></div>
              ) : (
                templates
                  .filter(t => templateCategory === "ALL" || t.category === templateCategory)
                  .map(t => (
                    <div
                      key={t.id}
                      onClick={() => selectTemplate(t.text, t.category)}
                      className="p-4 rounded-xl border border-border bg-surface hover:border-accent-indigo/50 hover:bg-accent-indigo-muted/20 cursor-pointer transition-all text-left"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium px-2 py-0.5 bg-card rounded">{t.category}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{t.text}</p>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RunPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-24"><LoadingSpinner size="lg" /></div>}>
      <RunPageContent />
    </Suspense>
  );
}
