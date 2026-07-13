"use client";

import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { PipelineBadge } from "@/components/dashboard/pipeline-badge";
import { PIPELINE_COLUMNS } from "@/lib/constants";
import { formatIDR, formatDate } from "@/lib/utils";
import type { Prospect } from "@/db/schema";
import Link from "next/link";
import { AlertTriangle, Calendar } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

async function fetchProspects(): Promise<Prospect[]> {
  const res = await fetch("/api/prospects");
  if (!res.ok) throw new Error("Gagal memuat data prospects");
  const json = await res.json();
  return json.data;
}

export default function DashboardPage() {
  const {
    data: prospects,
    isLoading,
    isError,
    error,
  } = useQuery({ queryKey: ["prospects"], queryFn: fetchProspects });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // PENTING: kalau API error, tampilkan error eksplisit — JANGAN fallback ke
  // 0/kosong diam-diam. Itu bug yang bikin masalah lama nggak ketauan
  // berhari-hari.
  if (isError) {
    return (
      <div className="ws-card p-6 flex items-start gap-3">
        <AlertTriangle className="text-[var(--color-negative)] shrink-0 mt-0.5" size={20} />
        <div>
          <p className="font-medium text-[var(--color-text)]">Gagal memuat dashboard</p>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            {error instanceof Error ? error.message : "Terjadi kesalahan tak terduga."}
          </p>
        </div>
      </div>
    );
  }

  const list = prospects ?? [];
  const total = list.length;
  const pipelineValue = list.filter((p) => p.status !== "gagal").length * 3_500_000; // estimasi rata-rata deal
  const closed = list.filter((p) => p.status === "closing").length;
  const closingRate = total > 0 ? Math.round((closed / total) * 100) : 0;

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const followUpsToday = list.filter(
    (p) => p.followUpNextAt && new Date(p.followUpNextAt) <= today && p.status !== "closing" && p.status !== "gagal"
  );

  const byStatus = PIPELINE_COLUMNS.map((col) => ({
    name: col.label,
    total: list.filter((p) => p.status === col.key).length,
    color: col.color,
  }));

  const recentProspects = [...list]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan prospek, pipeline, dan hal yang butuh perhatian hari ini."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Prospek" value={total.toString()} />
        <StatCard label="Pipeline Value (estimasi)" value={formatIDR(pipelineValue)} />
        <StatCard label="Closing Rate" value={`${closingRate}%`} />
        <StatCard label="Butuh Follow-up Hari Ini" value={followUpsToday.length.toString()} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 ws-card p-5">
          <p className="text-sm font-medium text-[var(--color-text)] mb-4">Prospek per Status</p>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={byStatus}>
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--color-text-faint)" fontSize={12} />
              <YAxis stroke="var(--color-text-faint)" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 12,
                  color: "var(--color-text)",
                }}
              />
              <Area type="monotone" dataKey="total" stroke="#7c3aed" fill="url(#colorTotal)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="ws-card p-5">
          <p className="text-sm font-medium text-[var(--color-text)] mb-4 flex items-center gap-2">
            <Calendar size={16} className="text-[var(--color-primary-light)]" />
            Follow-up Hari Ini
          </p>
          {followUpsToday.length === 0 ? (
            <p className="text-sm text-[var(--color-text-faint)]">
              Tidak ada prospect yang perlu di-follow-up hari ini. 🎉
            </p>
          ) : (
            <ul className="space-y-3">
              {followUpsToday.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/prospects/${p.id}`}
                    className="flex items-center justify-between text-sm hover:text-[var(--color-primary-light)] transition-colors"
                  >
                    <span className="truncate text-[var(--color-text)]">{p.businessName}</span>
                    <PipelineBadge status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="ws-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <p className="text-sm font-medium text-[var(--color-text)]">Prospek Terbaru</p>
          <Link href="/prospects" className="text-xs text-[var(--color-primary-light)] hover:underline">
            Lihat semua
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-[var(--color-text-faint)] uppercase tracking-wide">
              <th className="px-5 py-3 font-medium">Nama Bisnis</th>
              <th className="px-5 py-3 font-medium">Kota</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Dibuat</th>
            </tr>
          </thead>
          <tbody>
            {recentProspects.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-[var(--color-text-faint)]">
                  Belum ada prospect. Mulai dari halaman{" "}
                  <Link href="/prospecting" className="text-[var(--color-primary-light)] hover:underline">
                    Prospecting
                  </Link>
                  .
                </td>
              </tr>
            ) : (
              recentProspects.map((p) => (
                <tr key={p.id} className="border-t border-[var(--color-border)] hover:bg-white/[0.02]">
                  <td className="px-5 py-3">
                    <Link href={`/prospects/${p.id}`} className="text-[var(--color-text)] hover:text-[var(--color-primary-light)]">
                      {p.businessName}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-[var(--color-text-muted)]">{p.city}</td>
                  <td className="px-5 py-3">
                    <PipelineBadge status={p.status} />
                  </td>
                  <td className="px-5 py-3 text-[var(--color-text-muted)]">{formatDate(p.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 w-48 bg-white/5 rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 ws-card" />
        ))}
      </div>
      <div className="h-64 ws-card" />
    </div>
  );
}
