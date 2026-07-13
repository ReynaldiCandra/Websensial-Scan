"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useDroppable } from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { useState } from "react";
import Link from "next/link";
import { PIPELINE_COLUMNS } from "@/lib/constants";
import type { Prospect } from "@/db/schema";
import { formatDate } from "@/lib/utils";
import { GripVertical } from "lucide-react";

function KanbanCard({ prospect }: { prospect: Prospect }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: prospect.id,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={
        "ws-card p-3 mb-2 cursor-grab active:cursor-grabbing " + (isDragging ? "opacity-40" : "")
      }
      {...listeners}
      {...attributes}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/prospects/${prospect.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-primary-light)] leading-snug"
        >
          {prospect.businessName}
        </Link>
        <GripVertical size={14} className="text-[var(--color-text-faint)] shrink-0 mt-0.5" />
      </div>
      <p className="text-xs text-[var(--color-text-faint)] mt-1">{prospect.city}</p>
      {prospect.followUpNextAt && (
        <p className="text-[10px] text-[var(--color-primary-light)] mt-2">
          Follow-up: {formatDate(prospect.followUpNextAt)}
        </p>
      )}
    </div>
  );
}

function KanbanColumn({
  column,
  prospects,
}: {
  column: (typeof PIPELINE_COLUMNS)[number];
  prospects: Prospect[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.key });

  return (
    <div
      ref={setNodeRef}
      className={
        "flex flex-col rounded-2xl border p-3 min-h-[200px] transition-colors " +
        (isOver ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5" : "border-[var(--color-border)]")
      }
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: column.color }} />
          <p className="text-sm font-medium text-[var(--color-text)]">{column.label}</p>
        </div>
        <span className="text-xs text-[var(--color-text-faint)]">{prospects.length}</span>
      </div>
      <div className="flex-1">
        {prospects.map((p) => (
          <KanbanCard key={p.id} prospect={p} />
        ))}
        {prospects.length === 0 && (
          <p className="text-xs text-[var(--color-text-faint)] px-1 py-4 text-center">Kosong</p>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
  prospects,
  onStatusChange,
}: {
  prospects: Prospect[];
  onStatusChange: (id: string, status: string) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  function handleDragStart(e: DragStartEvent) {
    setActiveId(e.active.id as string);
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const newStatus = over.id as string;
    const prospect = prospects.find((p) => p.id === active.id);
    if (prospect && prospect.status !== newStatus) {
      onStatusChange(prospect.id, newStatus);
    }
  }

  const activeProspect = prospects.find((p) => p.id === activeId);

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {PIPELINE_COLUMNS.map((col) => (
          <KanbanColumn
            key={col.key}
            column={col}
            prospects={prospects.filter((p) => p.status === col.key)}
          />
        ))}
      </div>
      <DragOverlay>
        {activeProspect && (
          <div className="ws-card p-3 shadow-2xl">
            <p className="text-sm font-medium text-[var(--color-text)]">
              {activeProspect.businessName}
            </p>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
