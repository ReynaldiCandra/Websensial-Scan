"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { PageHeader } from "@/components/dashboard/page-header";
import { formatIDR } from "@/lib/utils";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import Link from "next/link";

type LineItem = { description: string; quantity: number; unitPrice: number };

const SERVICE_OPTIONS = [
  { value: "website", label: "Website" },
  { value: "meta_ads", label: "Meta Ads" },
  { value: "google_ads", label: "Google Ads" },
  { value: "bundle", label: "Bundle" },
];

export default function NewInvoicePage() {
  const router = useRouter();
  const [clientName, setClientName] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [serviceType, setServiceType] = useState("website");
  const [taxPercent, setTaxPercent] = useState(0);
  const [notes, setNotes] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [items, setItems] = useState<LineItem[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);

  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const tax = subtotal * (taxPercent / 100);
  const total = subtotal + tax;

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientAddress: clientAddress || undefined,
          serviceType,
          taxPercent,
          notes: notes || undefined,
          logoUrl: logoUrl || undefined,
          items: items.filter((i) => i.description.trim()),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ? JSON.stringify(json.error) : "Gagal membuat invoice");
      return json.data;
    },
    onSuccess: (invoice) => {
      router.push(`/invoices`);
      window.open(`/api/invoices/${invoice.id}/pdf`, "_blank");
    },
  });

  function updateItem(idx: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  return (
    <div>
      <Link
        href="/invoices"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] mb-4"
      >
        <ArrowLeft size={14} /> Kembali ke Invoices
      </Link>

      <PageHeader title="Buat Invoice Baru" description="Input manual, generate PDF white-label setelah disimpan." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="ws-card p-5 space-y-4">
            <p className="text-sm font-medium text-[var(--color-text)]">Info Klien</p>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Nama klien / bisnis"
              className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
            />
            <textarea
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              placeholder="Alamat (opsional)"
              rows={2}
              className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] outline-none"
              >
                {SERVICE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="URL logo custom (opsional, white-label)"
                className="bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          <div className="ws-card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-[var(--color-text)]">Item</p>
              <button
                onClick={() => setItems((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }])}
                className="text-xs font-medium text-[var(--color-primary-light)] flex items-center gap-1"
              >
                <Plus size={14} /> Tambah Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <input
                    value={item.description}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    placeholder="Deskripsi jasa"
                    className="flex-1 bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                    className="w-16 bg-transparent border border-[var(--color-border)] rounded-xl px-2 py-2 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) => updateItem(idx, { unitPrice: Number(e.target.value) })}
                    placeholder="Harga"
                    className="w-32 bg-transparent border border-[var(--color-border)] rounded-xl px-2 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
                  />
                  <button
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={items.length === 1}
                    className="p-2 text-[var(--color-text-faint)] hover:text-[var(--color-negative)] disabled:opacity-30"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <label className="text-xs text-[var(--color-text-faint)]">Pajak (%)</label>
              <input
                type="number"
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value))}
                className="w-20 bg-transparent border border-[var(--color-border)] rounded-lg px-2 py-1 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          <div className="ws-card p-5">
            <p className="text-sm font-medium text-[var(--color-text)] mb-2">Catatan</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan untuk invoice ini (opsional)"
              rows={2}
              className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>
        </div>

        <div className="ws-card p-5 h-fit space-y-3">
          <p className="text-sm font-medium text-[var(--color-text)] mb-2">Ringkasan</p>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-muted)]">Subtotal</span>
            <span className="text-[var(--color-text)]">{formatIDR(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-muted)]">Pajak</span>
            <span className="text-[var(--color-text)]">{formatIDR(tax)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold pt-3 border-t border-[var(--color-border)]">
            <span className="text-[var(--color-text)]">Total</span>
            <span className="text-[var(--color-text)]">{formatIDR(total)}</span>
          </div>

          {createMutation.isError && (
            <p className="text-xs text-[var(--color-negative)]">
              {(createMutation.error as Error).message}
            </p>
          )}

          <button
            onClick={() => createMutation.mutate()}
            disabled={
              createMutation.isPending || !clientName || items.every((i) => !i.description.trim())
            }
            className="w-full ws-gradient-primary text-white text-sm font-medium py-2.5 rounded-xl disabled:opacity-60 mt-2"
          >
            {createMutation.isPending ? "Menyimpan..." : "Simpan & Generate PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
