export type AuditResult = {
  performanceScore: number | null;
  seoScore: number | null;
  strategy: "mobile" | "desktop";
  raw: unknown;
};

/**
 * Panggil Google PageSpeed Insights v5 (gratis). Tanpa API key tetap bisa
 * jalan tapi kena rate limit ketat — sangat disarankan isi
 * GOOGLE_PAGESPEED_API_KEY di .env.local untuk pemakaian harian.
 */
export async function runWebsiteAudit(
  url: string,
  strategy: "mobile" | "desktop" = "mobile"
): Promise<AuditResult> {
  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY;
  const params = new URLSearchParams({
    url,
    strategy,
    category: "PERFORMANCE",
  });
  params.append("category", "SEO");
  if (apiKey) params.append("key", apiKey);

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`;

  const res = await fetch(endpoint, {
    // Audit bisa makan waktu di website berat — kasih ruang tapi tetap
    // dalam batas wajar untuk serverless function.
    signal: AbortSignal.timeout(28_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`PageSpeed API gagal (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const categories = data?.lighthouseResult?.categories;

  return {
    performanceScore: categories?.performance?.score != null ? Math.round(categories.performance.score * 100) : null,
    seoScore: categories?.seo?.score != null ? Math.round(categories.seo.score * 100) : null,
    strategy,
    raw: data,
  };
}
