// frontend/components/StatusBadge.tsx

const statusStyles: Record<string, string> = {
  DONE: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  RUNNING: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  PENDING: "bg-gray-500/15 text-gray-400 border-gray-500/30",
  FAILED: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

const dotColors: Record<string, string> = {
  DONE: "bg-emerald-400",
  RUNNING: "bg-amber-400",
  PENDING: "bg-gray-400",
  FAILED: "bg-rose-400",
};

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${statusStyles[status] || statusStyles.PENDING}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotColors[status] || dotColors.PENDING} ${status === "RUNNING" ? "animate-pulse" : ""}`}
      />
      {status}
    </span>
  );
}
