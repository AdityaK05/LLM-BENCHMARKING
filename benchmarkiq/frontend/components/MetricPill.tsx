// frontend/components/MetricPill.tsx

interface MetricPillProps {
  label: string;
  value: string | number;
  variant?: "default" | "best" | "worst";
}

const variantStyles = {
  default: "bg-card border-border text-foreground",
  best: "bg-accent-emerald-muted border-accent-emerald/30 text-accent-emerald",
  worst: "bg-accent-rose-muted border-accent-rose/30 text-accent-rose",
};

export function MetricPill({ label, value, variant = "default" }: MetricPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-mono font-medium ${variantStyles[variant]}`}
    >
      <span className="text-muted font-sans">{label}</span>
      {value}
    </span>
  );
}
