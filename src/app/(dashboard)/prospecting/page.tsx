"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/dashboard/page-header";
import { BUSINESS_CATEGORIES } from "@/lib/constants";
import { Search, Globe, Phone, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import type { ScanResult } from "@/types";

export default function ProspectingPage() {
  const [city, setCity] = useState("");
  const [categoryIdx, setCategoryIdx] = useState(0);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [fromCache, setFromCache] = useState(false);
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());
  const [validationError, setValidationError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const searchMutation = useMutation({
    mutationFn: async () => {
      const category = BUSINESS_CATEGORIES[categoryIdx];
      const res = await fetch("/api/prospecting/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city, category: category.label, osmTag: category.osmTag }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Pencarian gagal");
      return json as { data: ScanResult[]; fromCache: boolean };
    },
    onSuccess: (data) => {
      setResults(data.data);
      setFromCache(data.fromCache);
    },
  });

  const importMutation = useMutation({
    mutationFn: async (r: ScanResult) => {
      const category = BUSINESS_CATEGORIES[categoryIdx];
      const res = await fetch("/api/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: r.name,
          category: category.label,
          city,
          address: r.address ?? undefined,
          phone: r.phone ?? undefined,
          phoneSource: r.phone ? "osm" : undefined,
          hasWebsite: r.hasWebsite,
          websiteUrl: r.website ?? undefined,
          osmId: r.osmId,
          lat: r.lat,
          lon: r.lon,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Import gagal");
      return { osmId: r.osmId };
    },
    onSuccess: ({ osmId }) => {
      setImportedIds((prev) => new Set(prev).add(osmId));
      queryClient.invalidateQueries({ queryKey: ["prospects"] });
    },
  });

  const contactLookupMutation = useMutation({
    mutationFn: async (r: ScanResult) => {
      const res = await fetch("/api/prospecting/contact-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName: r.name, city }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal membuat link pencarian");
      return json.data.url as string;
    },
    onSuccess: (url) => window.open(url, "_blank"),
  });

  return (
    <div>
      <PageHeader
        title="Prospecting"
        description="Cari bisnis lokal via OpenStreetMap. Hasil di-cache 24 jam supaya pencarian kota yang sama jadi instan."
      />

      <div className="ws-card p-5 mb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (city.trim().length < 2) {
              setValidationError("Isi nama kota dulu (minimal 2 huruf) sebelum mencari.");
              return;
            }
            setValidationError(null);
            searchMutation.mutate();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Nama kota, mis. Bandung"
            className="flex-1 bg-transparent border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] focus:border-[var(--color-primary)] outline-none"
          />
          <select
            value={categoryIdx}
            onChange={(e) => setCategoryIdx(Number(e.target.value))}
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
          >
            {BUSINESS_CATEGORIES.map((cat, idx) => (
              <option key={cat.osmTag} value={idx}>
                {cat.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={searchMutation.isPending}
            className="ws-gradient-primary text-white px-5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {searchMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Cari
          </button>
        </form>

        {validationError && (
          <p className="mt-3 text-sm text-[var(--color-negative)]">{validationError}</p>
        )}
        {searchMutation.isError && (
          <p className="mt-3 text-sm text-[var(--color-negative)]">
            {(searchMutation.error as Error).message}
          </p>
        )}
        {searchMutation.isSuccess && (
          <p className="mt-3 text-xs text-[var(--color-text-faint)]">
            Ditemukan {results.length} bisnis{" "}
            {fromCache ? "(dari cache — instan, tidak hit Overpass)" : "(baru dari Overpass API)"}.
          </p>
        )}
      </div>

      {results.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((r) => {
            const imported = r.alreadyImported || importedIds.has(r.osmId);
            return (
              <div key={r.osmId} className="ws-card p-4 flex flex-col gap-3">
                <div>
                  <p className="font-medium text-[var(--color-text)]">{r.name}</p>
                  <p className="text-xs text-[var(--color-text-faint)] mt-0.5">
                    {r.address ?? "Alamat tidak tersedia dari OSM"}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={
                      "inline-flex items-center gap-1 px-2 py-0.5 ws-pill " +
                      (r.hasWebsite
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-violet-500/10 text-violet-400")
                    }
                  >
                    <Globe size={11} />
                    {r.hasWebsite ? "Sudah punya website" : "Belum punya website"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                  <Phone size={12} />
                  {r.phone ?? (
                    <button
                      onClick={() => contactLookupMutation.mutate(r)}
                      className="text-[var(--color-primary-light)] hover:underline inline-flex items-center gap-1"
                    >
                      Cari nomor di Google <ExternalLink size={11} />
                    </button>
                  )}
                </div>

                <button
                  disabled={imported || importMutation.isPending}
                  onClick={() => importMutation.mutate(r)}
                  className="mt-1 w-full text-sm font-medium py-2 rounded-xl border border-[var(--color-border)] disabled:opacity-60 disabled:cursor-not-allowed hover:border-[var(--color-primary)] transition-colors flex items-center justify-center gap-2"
                >
                  {imported ? (
                    <>
                      <CheckCircle2 size={14} className="text-emerald-400" /> Sudah di-import
                    </>
                  ) : (
                    "Import ke Prospects"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
