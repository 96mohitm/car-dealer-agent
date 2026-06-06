import { STAGE_COLORS, STAGE_LABELS, cn } from "@/lib/utils";

type StageBadgeProps = {
  stage: string;
  pulse?: boolean;
  className?: string;
};

export function StageBadge({ stage, pulse, className }: StageBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white",
        STAGE_COLORS[stage] ?? "bg-slate-500",
        pulse && "animate-pulseStage",
        className,
      )}
    >
      {STAGE_LABELS[stage] ?? stage.replace(/_/g, " ")}
    </span>
  );
}
