import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIDR(value: number | string) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export function formatDate(date: Date | string, opts?: Intl.DateTimeFormatOptions) {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...opts,
  }).format(d);
}

/** Format nomor WA Indonesia ke format internasional 62xxx buat wa.me link */
export function toWaLink(phone: string, message?: string) {
  let cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("0")) cleaned = "62" + cleaned.slice(1);
  if (cleaned.startsWith("+")) cleaned = cleaned.slice(1);
  const base = `https://wa.me/${cleaned}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Isi placeholder {{nama_bisnis}}, {{kota}}, {{kategori}} di template WA */
export function fillTemplate(
  template: string,
  vars: { businessName?: string | null; city?: string | null; category?: string | null }
) {
  return template
    .replaceAll("{{nama_bisnis}}", vars.businessName ?? "")
    .replaceAll("{{kota}}", vars.city ?? "")
    .replaceAll("{{kategori}}", vars.category ?? "");
}

export function scoreColor(score: number | null | undefined) {
  if (score == null) return "text-zinc-500";
  if (score >= 90) return "text-emerald-400";
  if (score >= 50) return "text-amber-400";
  return "text-rose-400";
}
