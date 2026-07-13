"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { SERVICE_TYPE_LABELS } from "@/lib/constants";
import { formatIDR, formatDate, cn } from "@/lib/utils";
import type { Invoice, InvoiceItem } from "@/db/schema";
import { Plus, Download, AlertTriangle } from "lucide-react";

type InvoiceWithItems = Invoice & { items: InvoiceItem[] };

async function fetchInvoices(): Promise<InvoiceWithItems[]> {
  const res = await fetch("/api/invoices");
  if (!res.ok) throw new Error("Gagal memuat invoices");
  return (await res.json()).data;
}

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-zinc-500/10 text-zinc-400",
  sent: "bg-blue-500/10 text-blue-400",
  paid: "bg-emerald-500/10 text-emerald-400",
  overdue: "bg-rose-500/10 text-rose-400",
};

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  sent: "Terkirim",
  paid: "Lunas",
  overdue: "Jatuh Tempo",
};

export default function InvoicesPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["invoices"],
    queryFn: fetchInvoices,
  });

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Riwayat invoice — generate PDF white-label per klien."
        action={
          <Link
            href="/invoices/new"
            className="ws-gradient-primary text-white text-sm font-medium px-4 py-2 rounded-xl flex items-center gap-2"
          >
            <Plus size={16} /> Buat Invoice
          </Link>
        }
      />

      {isLoading && <div className="h-64 ws-card animate-pulse" />}

      {isError && (
        <div className="ws-card p-6 flex items-start gap-3">
          <AlertTriangle className="text-[var(--color-negative)] shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-[var(--color-text-muted)]">
            {error instanceof Error ? error.message : "Gagal memuat invoices."}
          </p>
        </div>
      )}

      {data && (
        <div className="ws-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--color-text-faint)] uppercase tracking-wide">
                <th className="px-5 py-3 font-medium">No. Invoice</th>
                <th className="px-5 py-3 font-medium">Klien</th>
                <th className="px-5 py-3 font-medium">Jasa</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Terbit</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[var(--color-text-faint)]">
                    Belum ada invoice.
                  </td>
                </tr>
              ) : (
                data.map((inv) => (
                  <tr key={inv.id} className="border-t border-[var(--color-border)] hover:bg-white/[0.02]">
                    <td className="px-5 py-3 text-[var(--color-text)] font-medium">{inv.invoiceNumber}</td>
                    <td className="px-5 py-3 text-[var(--color-text-muted)]">{inv.clientName}</td>
                    <td className="px-5 py-3 text-[var(--color-text-muted)]">
                      {SERVICE_TYPE_LABELS[inv.serviceType]}
                    </td>
                    <td className="px-5 py-3 text-[var(--color-text)]">{formatIDR(inv.total)}</td>
                    <td className="px-5 py-3">
                      <span className={cn("text-xs px-2.5 py-1 ws-pill", STATUS_STYLE[inv.status])}>
                        {STATUS_LABEL[inv.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[var(--color-text-muted)]">{formatDate(inv.issueDate)}</td>
                    <td className="px-5 py-3 text-right">
                      <a
                        href={`/api/invoices/${inv.id}/pdf`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs text-[var(--color-primary-light)] hover:underline"
                      >
                        <Download size={12} /> PDF
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
