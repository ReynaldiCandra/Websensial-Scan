import type { Prospect, Audit } from "@/db/schema";

/**
 * Susun prompt siap-pakai untuk di-paste ke AI tool pilihan sendiri (v0,
 * Cursor, Claude, dst — di luar dashboard, sesuai desain "kamu tetap pegang
 * kendali kualitas"). Bukan generate website di sini.
 */
export function generateWebsitePrompt(prospect: Prospect, latestAudit?: Audit | null) {
  const lines: string[] = [];

  lines.push(
    `Buatkan landing page untuk bisnis lokal berikut. Gunakan bahasa Indonesia, tone profesional dan hangat, cocok untuk pelanggan di kota ini.`
  );
  lines.push("");
  lines.push(`Nama bisnis: ${prospect.businessName}`);
  if (prospect.category) lines.push(`Kategori: ${prospect.category}`);
  lines.push(`Kota: ${prospect.city}`);
  if (prospect.address) lines.push(`Alamat: ${prospect.address}`);
  if (prospect.phone) lines.push(`Kontak WA/telepon: ${prospect.phone}`);

  if (prospect.hasWebsite && latestAudit) {
    lines.push("");
    lines.push(
      `Catatan: bisnis ini SUDAH punya website lama dengan skor performa ${
        latestAudit.performanceScore ?? "-"
      }/100 dan skor SEO ${
        latestAudit.seoScore ?? "-"
      }/100 (hasil Google PageSpeed Insights). Buat versi baru yang jauh lebih cepat, mobile-friendly, dan SEO-friendly sebagai upgrade — ini akan dipakai sebagai contoh nyata ke calon klien untuk menunjukkan perbandingan sebelum/sesudah.`
    );
  } else {
    lines.push("");
    lines.push(
      `Catatan: bisnis ini BELUM punya website. Buat landing page pertama mereka: kesan pertama harus meyakinkan, jelas menjual jasa/produk utama, ada call-to-action untuk hubungi via WhatsApp.`
    );
  }

  lines.push("");
  lines.push(
    `Struktur yang dibutuhkan: Hero (nama bisnis + tagline singkat), Tentang/Layanan, Galeri/Produk (placeholder gambar boleh dulu), Testimoni (placeholder), Kontak dengan tombol WhatsApp, Footer.`
  );
  lines.push(
    `Desain: bersih, modern, warna yang sesuai dengan kategori bisnis "${prospect.category ?? "bisnis lokal"}", responsive mobile-first.`
  );

  return lines.join("\n");
}
