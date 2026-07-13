"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/dashboard/page-header";
import type { WaTemplate } from "@/db/schema";
import { Plus, Trash2, Power, AlertTriangle } from "lucide-react";

async function fetchTemplates(): Promise<WaTemplate[]> {
  const res = await fetch("/api/templates");
  if (!res.ok) throw new Error("Gagal memuat template");
  return (await res.json()).data;
}

export default function TemplatesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [content, setContent] = useState("");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["templates"],
    queryFn: fetchTemplates,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, content }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal membuat template");
      return json.data;
    },
    onSuccess: () => {
      setName("");
      setContent("");
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch("/api/templates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive }),
      });
      if (!res.ok) throw new Error("Gagal update template");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["templates"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/templates?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal hapus template");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["templates"] }),
  });

  return (
    <div>
      <PageHeader
        title="WA Templates"
        description="Kelola pesan follow-up. Pakai {{nama_bisnis}}, {{kota}}, {{kategori}} untuk auto-fill."
      />

      <div className="ws-card p-5 mb-6">
        <p className="text-sm font-medium text-[var(--color-text)] mb-3">Buat Template Baru</p>
        <div className="space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama template, mis. Follow-up Pertama"
            className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={"Halo min {{nama_bisnis}}, saya lihat usaha di {{kota}} ini..."}
            rows={3}
            className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
          />
          <button
            onClick={() => name && content && createMutation.mutate()}
            disabled={createMutation.isPending || !name || !content}
            className="ws-gradient-primary text-white text-sm font-medium px-4 py-2 rounded-xl flex items-center gap-2 disabled:opacity-60"
          >
            <Plus size={15} /> Simpan Template
          </button>
        </div>
      </div>

      {isLoading && <div className="h-40 ws-card animate-pulse" />}

      {isError && (
        <div className="ws-card p-6 flex items-start gap-3">
          <AlertTriangle className="text-[var(--color-negative)] shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-[var(--color-text-muted)]">
            {error instanceof Error ? error.message : "Gagal memuat template."}
          </p>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {data.map((t) => (
            <div key={t.id} className="ws-card p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="font-medium text-[var(--color-text)]">{t.name}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => toggleMutation.mutate({ id: t.id, isActive: !t.isActive })}
                    title={t.isActive ? "Nonaktifkan" : "Aktifkan"}
                    className={
                      "p-1.5 rounded-lg " +
                      (t.isActive ? "text-emerald-400" : "text-[var(--color-text-faint)]")
                    }
                  >
                    <Power size={14} />
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(t.id)}
                    className="p-1.5 rounded-lg text-[var(--color-text-faint)] hover:text-[var(--color-negative)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] whitespace-pre-wrap">{t.content}</p>
              {!t.isActive && (
                <span className="inline-block mt-2 text-[10px] text-[var(--color-text-faint)] ws-pill bg-white/5 px-2 py-0.5">
                  Nonaktif
                </span>
              )}
            </div>
          ))}
          {data.length === 0 && (
            <p className="text-sm text-[var(--color-text-faint)] col-span-2 text-center py-8">
              Belum ada template.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
