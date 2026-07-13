"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/dashboard/page-header";
import type { Settings } from "@/db/schema";
import { Check } from "lucide-react";

async function fetchSettings(): Promise<Settings | null> {
  const res = await fetch("/api/settings");
  if (!res.ok) throw new Error("Gagal memuat settings");
  return (await res.json()).data;
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });

  const [form, setForm] = useState({
    agencyName: "",
    agencyAddress: "",
    agencyPhone: "",
    agencyEmail: "",
    logoUrl: "",
    invoicePrefix: "INV",
    bankDetails: "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        agencyName: data.agencyName ?? "",
        agencyAddress: data.agencyAddress ?? "",
        agencyPhone: data.agencyPhone ?? "",
        agencyEmail: data.agencyEmail ?? "",
        logoUrl: data.logoUrl ?? "",
        invoicePrefix: data.invoicePrefix ?? "INV",
        bankDetails: data.bankDetails ?? "",
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ? JSON.stringify(json.error) : "Gagal menyimpan");
      return json.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const field = (key: keyof typeof form, label: string, placeholder?: string, multiline = false) => (
    <div>
      <label className="text-xs text-[var(--color-text-faint)] mb-1 block">{label}</label>
      {multiline ? (
        <textarea
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          placeholder={placeholder}
          rows={2}
          className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
        />
      ) : (
        <input
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          placeholder={placeholder}
          className="w-full bg-transparent border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] outline-none focus:border-[var(--color-primary)]"
        />
      )}
    </div>
  );

  return (
    <div>
      <PageHeader title="Settings" description="Profil agency — dipakai sebagai default logo & info di invoice." />

      <div className="ws-card p-5 max-w-2xl space-y-4">
        {field("agencyName", "Nama Agency")}
        {field("agencyAddress", "Alamat", undefined, true)}
        <div className="grid grid-cols-2 gap-4">
          {field("agencyPhone", "Telepon")}
          {field("agencyEmail", "Email")}
        </div>
        {field("logoUrl", "URL Logo Default", "https://.../logo.png")}
        {field("invoicePrefix", "Prefix Nomor Invoice", "INV")}
        {field("bankDetails", "Info Rekening / Pembayaran", "BCA 1234567890 a.n. ...", true)}

        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="ws-gradient-primary text-white text-sm font-medium px-4 py-2 rounded-xl flex items-center gap-2 disabled:opacity-60"
        >
          {saved ? <Check size={15} /> : null}
          {saveMutation.isPending ? "Menyimpan..." : saved ? "Tersimpan" : "Simpan Perubahan"}
        </button>

        {saveMutation.isError && (
          <p className="text-xs text-[var(--color-negative)]">
            {(saveMutation.error as Error).message}
          </p>
        )}
      </div>
    </div>
  );
}
