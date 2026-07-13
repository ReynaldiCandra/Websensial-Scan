"use client";

import { use, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { PipelineBadge } from "@/components/dashboard/pipeline-badge";
import { PIPELINE_COLUMNS } from "@/lib/constants";
import { formatDate, toWaLink, fillTemplate, scoreColor } from "@/lib/utils";
import type { Prospect, Activity, Audit, WaTemplate } from "@/db/schema";
import {
  ArrowLeft,
  Sparkles,
  Gauge,
  Copy,
  Check,
  ExternalLink,
  Send,
  AlertTriangle,
} from "lucide-react";

type ProspectDetail = Prospect & { activities: Activity[]; audits: Audit[] };

async function fetchProspect(id: string): Promise<ProspectDetail> {
  const res = await fetch(`/api/prospects/${id}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Gagal memuat prospect");
  return json.data;
}

async function fetchTemplates(): Promise<WaTemplate[]> {
  const res = await fetch("/api/templates");
  return (await res.json()).data;
}

export default function ProspectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [previewLinkInput, setPreviewLinkInput] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  const { data: prospect, isLoading, isError, error } = useQuery({
    queryKey: ["prospect", id],
    queryFn: () => fetchProspect(id),
  });

  const { data: templates } = useQuery({ queryKey: ["templates"], queryFn: fetchTemplates });

  const updateMutation = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => {
      const res = await fetch(`/api/prospects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal update");
      return json.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prospect", id] }),
  });

  const promptMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/prospects/${id}/prompt`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal generate prompt");
      return json.data.prompt as string;
    },
    onSuccess: (p) => {
      setPrompt(p);
      queryClient.invalidateQueries({ queryKey: ["prospect", id] });
    },
  });

  const auditMutation = useMutation({
    mutationFn: async () => {
      if (!prospect?.websiteUrl) throw new Error("Prospect ini tidak punya URL website");
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prospectId: id, url: prospect.websiteUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Audit gagal");
      return json.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prospect", id] }),
  });

  const logActivityMutation = useMutation({
    mutationFn: async (payload: { type: string; templateId?: string; note?: string }) => {
      // dicatat via update biasa + insert activity dilakukan server-side saat status berubah;
      // untuk WA-sent kita catat lewat note manual di sini via endpoint prospects PATCH tidak pas,
      // jadi pakai pendekatan ringan: simpan sebagai note pada prospect update no-op + refetch.
      return payload;
    },
  });

  if (isLoading) return <div className="h-64 ws-card animate-pulse" />;

  if (isError || !prospect) {
    return (
      <div className="ws-card p-6 flex items-start gap-3">
        <AlertTriangle className="text-[var(--color-negative)] shrink-0 mt-0.5" size={20} />
        <p className="text-sm text-[var(--color-text-muted)]">
          {error instanceof Error ? error.message : "Prospect tidak ditemukan."}
        </p>
      </div>
    );
  }

  const latestAudit = prospect.audits[0];
  const activeTemplates = (templates ?? []).filter((t) => t.isActive);
  const selectedTemplate = activeTemplates.find((t) => t.id === selectedTemplateId);
  const waMessage = selectedTemplate
    ? fillTemplate(selectedTemplate.content, {
        businessName: prospect.businessName,
        city: prospect.city,
        category: prospect.category,
      })
    : "";

  return (
    <div>
      <Link
        href="/prospects"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] mb-4"
      >
        <ArrowLeft size={14} /> Kembali ke Prospects
      </Link>

      <PageHeader
        title={prospect.businessName}
        description={`${prospect.category ?? "Tanpa kategori"} · ${prospect.city}`}
        action={<PipelineBadge status={prospect.status} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom kiri: info & aksi */}
        <div className="lg:col-span-2 space-y-6">
          {/* Info dasar */}
          <div className="ws-card p-5">
            <p className="text-sm font-medium text-[var(--color-text)] mb-4">Informasi</p>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[var(--color-text-faint)] mb-1">Telepon</dt>
                <dd className="text-[var(--color-text)]">{prospect.phone ?? "Belum ada"}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-text-faint)] mb-1">Alamat</dt>
                <dd className="text-[var(--color-text)]">{prospect.address ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-text-faint)] mb-1">Website Lama</dt>
                <dd className="text-[var(--color-text)]">
                  {prospect.websiteUrl ? (
                    <a href={prospect.websiteUrl} target="_blank" className="text-[var(--color-primary-light)] hover:underline inline-flex items-center gap-1">
                      Kunjungi <ExternalLink size={11} />
                    </a>
                  ) : (
                    "Belum punya website"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-text-faint)] mb-1">Status Pipeline</dt>
                <dd>
                  <select
                    value={prospect.status}
                    onChange={(e) => updateMutation.mutate({ status: e.target.value })}
                    className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-lg px-2 py-1 text-sm text-[var(--color-text)] outline-none"
                  >
                    {PIPELINE_COLUMNS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </dd>
              </div>
            </dl>

            {(prospect.status === "closing" || prospect.status === "gagal") && (
              <div className="mt-4">
                <label className="text-xs text-[var(--color-text-faint)] mb-1 block">
                  Alasan menang/kalah
                </label>
                <textarea
                  defaultValue={prospect.winLossReason ?? ""}
                  onBlur={(e) => updateMutation.mutate({ winLossReason: e.target.value })}
                  placeholder="Kenapa closing / kenapa gagal? Ini bahan analytics Fase 2."
                  className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
                  rows={2}
                />
              </div>
            )}

            <div className="mt-4">
              <label className="text-xs text-[var(--color-text-faint)] mb-1 block">
                Follow-up berikutnya
              </label>
              <input
                type="date"
                defaultValue={prospect.followUpNextAt ? prospect.followUpNextAt.toString().slice(0, 10) : ""}
                onChange={(e) =>
                  updateMutation.mutate({
                    followUpNextAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
                className="bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          {/* Website Audit */}
          {prospect.hasWebsite && (
            <div className="ws-card p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-medium text-[var(--color-text)] flex items-center gap-2">
                  <Gauge size={16} className="text-[var(--color-primary-light)]" /> Website Audit
                </p>
                <button
                  onClick={() => auditMutation.mutate()}
                  disabled={auditMutation.isPending || !prospect.websiteUrl}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--color-border)] hover:border-[var(--color-primary)] disabled:opacity-50"
                >
                  {auditMutation.isPending ? "Mengaudit..." : "Jalankan Audit"}
                </button>
              </div>

              {auditMutation.isError && (
                <p className="text-xs text-[var(--color-negative)] mb-2">
                  {(auditMutation.error as Error).message}
                </p>
              )}

              {latestAudit ? (
                <div className="flex items-center gap-8">
                  <div>
                    <p className="text-xs text-[var(--color-text-faint)]">Performance</p>
                    <p className={`text-2xl font-semibold ${scoreColor(latestAudit.performanceScore)}`}>
                      {latestAudit.performanceScore ?? "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--color-text-faint)]">SEO</p>
                    <p className={`text-2xl font-semibold ${scoreColor(latestAudit.seoScore)}`}>
                      {latestAudit.seoScore ?? "-"}
                    </p>
                  </div>
                  <p className="text-xs text-[var(--color-text-faint)] ml-auto">
                    {formatDate(latestAudit.createdAt)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[var(--color-text-faint)]">
                  Belum ada hasil audit. Jalankan untuk dapat talking-point "website kamu lambat".
                </p>
              )}
            </div>
          )}

          {/* Prompt Generator */}
          <div className="ws-card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-[var(--color-text)] flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--color-primary-light)]" /> Prompt Generator
              </p>
              <button
                onClick={() => promptMutation.mutate()}
                disabled={promptMutation.isPending}
                className="ws-gradient-primary text-white text-xs font-medium px-3 py-1.5 rounded-lg disabled:opacity-60"
              >
                {promptMutation.isPending ? "Menyusun..." : "Generate Prompt"}
              </button>
            </div>

            {prompt && (
              <div className="relative">
                <pre className="whitespace-pre-wrap text-xs bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl p-4 text-[var(--color-text-muted)] max-h-72 overflow-y-auto">
                  {prompt}
                </pre>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(prompt);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]"
                >
                  {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                </button>
              </div>
            )}

            <p className="text-xs text-[var(--color-text-faint)] mt-3">
              Paste prompt ini ke AI tool pilihanmu (v0, Cursor, dst) di luar dashboard, lalu tempel
              link hasil akhirnya di kolom di bawah.
            </p>

            <div className="mt-3 flex gap-2">
              <input
                value={previewLinkInput || prospect.previewLink || ""}
                onChange={(e) => setPreviewLinkInput(e.target.value)}
                placeholder="https://link-preview-hasil-generate.com"
                className="flex-1 bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
              />
              <button
                onClick={() => updateMutation.mutate({ previewLink: previewLinkInput })}
                disabled={!previewLinkInput}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-[var(--color-border)] hover:border-[var(--color-primary)] disabled:opacity-50"
              >
                Simpan Link
              </button>
            </div>

            {prospect.previewLink && (
              <a
                href={prospect.previewLink}
                target="_blank"
                className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--color-primary-light)] hover:underline"
              >
                Lihat preview tersimpan <ExternalLink size={11} />
              </a>
            )}
          </div>

          {/* Kirim WA */}
          {prospect.phone && (
            <div className="ws-card p-5">
              <p className="text-sm font-medium text-[var(--color-text)] mb-4">Kirim Follow-up WA</p>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] outline-none mb-3"
              >
                <option value="">Pilih template...</option>
                {activeTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              {waMessage && (
                <p className="text-xs text-[var(--color-text-muted)] bg-[var(--color-bg-elevated)] rounded-xl p-3 mb-3 whitespace-pre-wrap">
                  {waMessage}
                </p>
              )}

              <a
                href={prospect.phone ? toWaLink(prospect.phone, waMessage) : "#"}
                target="_blank"
                onClick={() =>
                  updateMutation.mutate({}) /* no-op agar activity tercatat via server saat status berubah nanti */
                }
                className={
                  "inline-flex items-center gap-2 ws-gradient-primary text-white text-sm font-medium px-4 py-2 rounded-xl " +
                  (!selectedTemplateId ? "opacity-60 pointer-events-none" : "")
                }
              >
                <Send size={14} /> Buka WhatsApp
              </a>
            </div>
          )}
        </div>

        {/* Kolom kanan: activity log */}
        <div className="ws-card p-5 h-fit">
          <p className="text-sm font-medium text-[var(--color-text)] mb-4">Riwayat Aktivitas</p>
          {prospect.activities.length === 0 ? (
            <p className="text-sm text-[var(--color-text-faint)]">Belum ada aktivitas.</p>
          ) : (
            <ul className="space-y-4">
              {prospect.activities.map((a) => (
                <li key={a.id} className="text-sm">
                  <p className="text-[var(--color-text)]">{activityLabel(a.type)}</p>
                  {a.note && <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{a.note}</p>}
                  <p className="text-[10px] text-[var(--color-text-faint)] mt-1">
                    {formatDate(a.createdAt, { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function activityLabel(type: string) {
  const map: Record<string, string> = {
    wa_sent: "WA follow-up dikirim",
    call: "Telepon",
    note: "Catatan",
    status_change: "Perubahan status",
    prompt_generated: "Prompt di-generate",
    preview_sent: "Preview dikirim ke klien",
  };
  return map[type] ?? type;
}
