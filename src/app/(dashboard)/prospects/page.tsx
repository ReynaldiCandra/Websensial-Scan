"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/dashboard/page-header";
import { PipelineBadge } from "@/components/dashboard/pipeline-badge";
import { KanbanBoard } from "@/components/dashboard/kanban-board";
import { formatDate } from "@/lib/utils";
import type { Prospect } from "@/db/schema";
import Link from "next/link";
import { LayoutGrid, List as ListIcon, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

async function fetchProspects(): Promise<Prospect[]> {
  const res = await fetch("/api/prospects");
  if (!res.ok) throw new Error("Gagal memuat data prospects");
  return (await res.json()).data;
}

export default function ProspectsPage() {
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["prospects"],
    queryFn: fetchProspects,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/prospects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Gagal update status");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prospects"] }),
  });

  return (
    <div>
      <PageHeader
        title="Prospects"
        description="Kelola pipeline dari Baru sampai Closing."
        action={
          <div className="flex items-center gap-1 ws-card p-1">
            <button
              onClick={() => setView("kanban")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5",
                view === "kanban" ? "bg-[var(--color-primary)]/15 text-[var(--color-primary-light)]" : "text-[var(--color-text-muted)]"
              )}
            >
              <LayoutGrid size={14} /> Kanban
            </button>
            <button
              onClick={() => setView("list")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5",
                view === "list" ? "bg-[var(--color-primary)]/15 text-[var(--color-primary-light)]" : "text-[var(--color-text-muted)]"
              )}
            >
              <ListIcon size={14} /> List
            </button>
          </div>
        }
      />

      {isLoading && <div className="h-64 ws-card animate-pulse" />}

      {isError && (
        <div className="ws-card p-6 flex items-start gap-3">
          <AlertTriangle className="text-[var(--color-negative)] shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-[var(--color-text-muted)]">
            {error instanceof Error ? error.message : "Gagal memuat prospects."}
          </p>
        </div>
      )}

      {data && view === "kanban" && (
        <KanbanBoard
          prospects={data}
          onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
        />
      )}

      {data && view === "list" && (
        <div className="ws-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--color-text-faint)] uppercase tracking-wide">
                <th className="px-5 py-3 font-medium">Nama Bisnis</th>
                <th className="px-5 py-3 font-medium">Kota</th>
                <th className="px-5 py-3 font-medium">Kategori</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Follow-up</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id} className="border-t border-[var(--color-border)] hover:bg-white/[0.02]">
                  <td className="px-5 py-3">
                    <Link href={`/prospects/${p.id}`} className="text-[var(--color-text)] hover:text-[var(--color-primary-light)]">
                      {p.businessName}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-[var(--color-text-muted)]">{p.city}</td>
                  <td className="px-5 py-3 text-[var(--color-text-muted)]">{p.category ?? "-"}</td>
                  <td className="px-5 py-3">
                    <PipelineBadge status={p.status} />
                  </td>
                  <td className="px-5 py-3 text-[var(--color-text-muted)]">
                    {p.followUpNextAt ? formatDate(p.followUpNextAt) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
