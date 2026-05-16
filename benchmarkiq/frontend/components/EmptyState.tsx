// frontend/components/EmptyState.tsx
import Link from "next/link";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({ icon, title, description, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
      <div className="p-4 rounded-2xl bg-card border border-border mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold mt-2">{title}</h3>
      <p className="text-muted text-sm mt-1 max-w-md">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 px-5 py-2.5 bg-accent-indigo hover:bg-accent-indigo-hover text-white rounded-lg text-sm font-medium transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
