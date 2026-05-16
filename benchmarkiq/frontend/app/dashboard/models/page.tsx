// frontend/app/dashboard/models/page.tsx
"use client";

import { useEffect, useState } from "react";
import { api, Model } from "@/lib/api";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { ModelBadge } from "@/components/ModelBadge";
import { Cpu, DollarSign, Check, X } from "lucide-react";

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getModels()
      .then((res) => setModels(res.models))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Models</h1>
          <p className="text-muted text-sm mt-1">
            Available LLM models for benchmarking
          </p>
        </div>
        <button
          onClick={() => api.seedModels().then((res) => setModels(res.models))}
          className="px-4 py-2 bg-card border border-border rounded-lg text-xs text-muted hover:text-foreground hover:border-border-hover transition-all cursor-pointer"
        >
          Re-seed Models
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {models.map((model, i) => {
          const providerGradients: Record<string, string> = {
            GOOGLE: "from-cyan-500 to-blue-500",
            GROQ: "from-amber-500 to-orange-500",
            OPENROUTER: "from-rose-500 to-pink-500",
          };
          const gradient = providerGradients[model.provider] || "from-indigo-500 to-purple-500";

          return (
            <div
              key={model.id}
              className="bg-card border border-border rounded-xl p-5 hover:border-border-hover transition-all animate-fade-in opacity-0 relative overflow-hidden"
              style={{ animationDelay: `${i * 80}ms`, animationFillMode: "forwards" }}
            >
              {/* Provider gradient strip */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${gradient}`} />

              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center">
                    <Cpu className="w-5 h-5 text-muted" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{model.name}</h3>
                    <ModelBadge name={model.provider} provider={model.provider} />
                  </div>
                </div>
                <span
                  className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                    model.isActive
                      ? "bg-accent-emerald-muted text-accent-emerald"
                      : "bg-accent-rose-muted text-accent-rose"
                  }`}
                >
                  {model.isActive ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  {model.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="space-y-2 text-xs text-muted">
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-surface px-2 py-1 rounded">{model.slug}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <DollarSign className="w-3 h-3" />
                  <span>${model.costPerToken.toFixed(8)}/token</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
