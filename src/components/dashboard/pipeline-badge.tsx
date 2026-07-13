import { PIPELINE_COLUMNS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function PipelineBadge({ status }: { status: string }) {
  const col = PIPELINE_COLUMNS.find((c) => c.key === status) ?? PIPELINE_COLUMNS[0];

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium ws-pill"
      style={{
        backgroundColor: `${col.color}1a`,
        color: col.color,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: col.color }} />
      {col.label}
    </span>
  );
}
