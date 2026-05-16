// frontend/components/ModelBadge.tsx

const providerColors: Record<string, string> = {
  GOOGLE: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  GROQ: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  OPENROUTER: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

const providerDots: Record<string, string> = {
  GOOGLE: "bg-cyan-400",
  GROQ: "bg-amber-400",
  OPENROUTER: "bg-rose-400",
};

interface ModelBadgeProps {
  name: string;
  provider: string;
}

export function ModelBadge({ name, provider }: ModelBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${providerColors[provider] || "bg-card border-border text-foreground"}`}
    >
      <span
        className={`w-2 h-2 rounded-full ${providerDots[provider] || "bg-muted"}`}
      />
      {name}
    </span>
  );
}
