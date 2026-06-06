import { cn } from "@/lib/utils";

type ScoreBarProps = {
  label: string;
  value: number | null | undefined;
  className?: string;
};

export function ScoreBar({ label, value, className }: ScoreBarProps) {
  const pct = value != null ? Math.round(value * 100) : 0;
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value != null ? value.toFixed(2) : "—"}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
