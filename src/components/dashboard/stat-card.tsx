import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function StatCard({
  label,
  value,
  delta,
  deltaLabel = "vs bulan lalu",
}: {
  label: string;
  value: string;
  delta?: number; // persen, positif/negatif
  deltaLabel?: string;
}) {
  const isPositive = (delta ?? 0) >= 0;

  return (
    <div className="ws-card p-5">
      <p className="text-sm text-[var(--color-text-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--color-text)]">
        {value}
      </p>
      {delta !== undefined && (
        <div
          className={cn(
            "mt-2 inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 ws-pill",
            isPositive
              ? "bg-[var(--color-positive)]/10 text-[var(--color-positive)]"
              : "bg-[var(--color-negative)]/10 text-[var(--color-negative)]"
          )}
        >
          {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(delta)}% <span className="text-[var(--color-text-faint)] font-normal">{deltaLabel}</span>
        </div>
      )}
    </div>
  );
}
