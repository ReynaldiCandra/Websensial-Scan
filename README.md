# Websensial CRM — Fase 1

Rebuild total dari `websensial-tools-scan` (lihat `PROJECT-BRIEF.md` untuk konteks
lengkap kenapa rebuild). Single Next.js App Router package — tidak ada lagi
boundary monorepo Express/serverless yang jadi sumber bug lama.

## Stack

Next.js 16 (App Router) · Drizzle ORM · Supabase Postgres · TanStack Query ·
Tailwind CSS v4 · Recharts · @react-pdf/renderer · @dnd-kit

## Setup Lokal

```bash
npm install
cp .env.example .env.local
# isi DATABASE_URL & DIRECT_URL dengan connection string "Transaction pooler"
# dari Supabase (BUKAN Direct Connection — itu IPv6-only dan bikin
# drizzle-kit push macet, ini penyebab masalah di project lama).

npm run db:push        # push schema ke Supabase
psql "$DATABASE_URL" -f drizzle/seed.sql   # opsional: seed template WA + settings

npm run dev             # buka http://localhost:3000
```

## Deploy ke Vercel

1. Push repo ini ke GitHub (repo baru, sesuai keputusan di project brief).
2. Import project di Vercel, set region **sin1** (sudah di-pin di `vercel.json`,
   samakan dengan region Supabase project kamu untuk hindari masalah latency lama).
3. Isi environment variables di Vercel: `DATABASE_URL`, `DIRECT_URL`,
   `GOOGLE_PAGESPEED_API_KEY`, `CRON_SECRET`.
4. Push ke `main` → GitHub Actions jalanin typecheck + build otomatis
   (`.github/workflows/typecheck.yml`) sebelum kamu tahu Vercel bakal gagal atau tidak.
5. Vercel Cron (`/api/cron/ping`, jadwal harian) otomatis jaga Supabase free
   tier supaya tidak auto-pause.

## Fitur Fase 1 (checklist dari project brief)

- [x] Setup project Next.js + Drizzle + Supabase + Vercel
- [x] Dashboard ringkasan (total prospek, pipeline value, closing rate, follow-up hari ini)
- [x] Prospects CRUD + Pipeline Kanban (drag-and-drop antar status)
- [x] Prospecting — cari via Overpass API + cache 24 jam + fallback ke cache basi kalau Overpass down
- [x] Kontak fallback — link pencarian Google otomatis kalau nomor kosong
- [x] Website Audit — Google PageSpeed Insights (performance + SEO score)
- [x] Prompt Generator — susun prompt + kolom input manual link preview
- [x] Settings (profil agency, dipakai default logo/rekening di invoice)
- [x] Dark/light theme + sidebar nav
- [x] Reminder follow-up — field tanggal + widget dashboard
- [x] Deteksi duplikat saat scan (ditandai `alreadyImported`)
- [x] GitHub Actions typecheck otomatis
- [x] Vercel Cron anti auto-pause Supabase
- [x] WA Templates — CRUD + auto-fill placeholder
- [x] Invoices — input manual, generate PDF white-label (logo custom per invoice)

## Yang sengaja belum dikerjakan di Fase 1

Sesuai roadmap di project brief: Closing Rate Analytics (chart per kota/kategori/
template) dan Ads Management funnel masuk Fase 2 & 3, setelah Fase 1 stabil
dipakai harian. Kolom yang dibutuhkan (`service_type`, `win_loss_reason`, dst)
sudah disiapkan di schema supaya migrasi nanti tidak perlu ubah struktur data.

## Catatan Teknis

- **Kenapa Route Handler, bukan Express**: `app/api/**/route.ts` berjalan
  native di Vercel tanpa perlu di-bundle lintas package — akar masalah
  `ERR_REQUIRE_ESM` dan typecheck gagal di project lama sudah tidak ada ruang untuk terjadi.
- **Kenapa cache-first di Prospecting**: hasil Overpass disimpan di tabel
  `scan_cache` (`src/lib/overpass.ts`). Kalau Overpass down, sistem otomatis fallback
  ke cache lama (walau sudah > 24 jam) daripada gagal total.
- **Kenapa tidak ada `|| 0` di dashboard**: query yang gagal ditampilkan sebagai
  state error eksplisit (`src/app/(dashboard)/page.tsx`), bukan disembunyikan
  jadi angka 0 — ini bug spesifik yang disebutkan di project brief.
