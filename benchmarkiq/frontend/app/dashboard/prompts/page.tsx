// frontend/app/dashboard/prompts/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/lib/session";
import { api, Prompt } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/empty-state";
import { FileText, Plus, Trash2, Play, X } from "lucide-react";

const CATEGORIES = ["CODING", "MATH", "REASONING", "QA", "SAFETY"];
const categoryEmoji: Record<string, string> = {
  CODING: "💻", MATH: "🔢", REASONING: "🧠", QA: "📚", SAFETY: "🛡️",
};

export default function PromptsPage() {
  const router = useRouter();
  const { accessToken, isLoading: authLoading } = useAuthSession();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ text: "", category: "REASONING" });

  useEffect(() => {
    if (!accessToken) return;
    api.getPrompts(accessToken)
      .then((res) => setPrompts(res.prompts))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [accessToken]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || form.text.length < 10) return;
    setSubmitting(true);
    try {
      const res = await api.createPrompt(form, accessToken);
      setPrompts([res.prompt, ...prompts]);
      setForm({ text: "", category: "REASONING" });
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!accessToken || !confirm("Delete this prompt?")) return;
    try {
      await api.deletePrompt(id, accessToken);
      setPrompts(prompts.filter((p) => p.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  if (authLoading || loading) {
    return <div className="flex items-center justify-center py-24"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Prompts</h1>
          <p className="text-muted text-sm mt-1">Manage your test prompts</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-4 py-2 bg-accent-indigo hover:bg-accent-indigo-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Prompt"}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-accent-rose-muted border border-accent-rose/30 rounded-lg text-sm text-accent-rose">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-card border border-accent-indigo/30 rounded-xl p-6 space-y-4 animate-slide-up">
          <div>
            <label className="block text-sm font-medium mb-1.5">Prompt Text</label>
            <textarea
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              required
              minLength={10}
              rows={4}
              className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo transition-all resize-none placeholder:text-muted-foreground"
              placeholder="Enter your test prompt (min 10 chars)..."
            />
          </div>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo transition-all cursor-pointer appearance-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{categoryEmoji[c]} {c}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-accent-indigo hover:bg-accent-indigo-hover disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              {submitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      )}

      {prompts.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-8 h-8 text-muted" />}
          title="No prompts yet"
          description="Create your first prompt to start benchmarking LLMs."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prompts.map((prompt, i) => (
            <div
              key={prompt.id}
              className="bg-card border border-border rounded-xl p-5 hover:border-border-hover transition-all group animate-fade-in opacity-0"
              style={{ animationDelay: `${i * 60}ms`, animationFillMode: "forwards" }}
            >
              <div className="flex items-start gap-3 mb-3">
                <span className="text-xl">{categoryEmoji[prompt.category] || "📋"}</span>
                <p className="text-sm leading-relaxed line-clamp-3 flex-1">{prompt.text}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border/50">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="px-2 py-0.5 bg-surface rounded">{prompt.category}</span>
                  <span>{prompt._count?.runs || 0} runs</span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => router.push(`/dashboard/run?prompt=${encodeURIComponent(prompt.text)}&category=${prompt.category}`)}
                    className="p-1.5 text-muted hover:text-accent-indigo rounded-md hover:bg-accent-indigo-muted transition-all cursor-pointer"
                    title="Run benchmark"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(prompt.id)}
                    className="p-1.5 text-muted hover:text-accent-rose rounded-md hover:bg-accent-rose-muted transition-all cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
