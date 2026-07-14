import { db } from "@/db";
import { scanCache, prospects } from "@/db/schema";
import { and, eq, gt } from "drizzle-orm";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const CACHE_TTL_HOURS = 24;

export type ScanResult = {
  osmId: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  address: string | null;
  phone: string | null;
  website: string | null;
  hasWebsite: boolean;
  alreadyImported: boolean; // true kalau sudah ada di tabel prospects (dedup)
};

/**
 * Cari nama kota -> bounding box pakai Nominatim (gratis, satu request kecil,
 * tidak perlu API key). Dipisah dari Overpass supaya query utama tetap ringan.
 */
async function geocodeCity(city: string) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    city + ", Indonesia"
  )}&limit=1`;

  const res = await fetch(url, {
    headers: { "User-Agent": "WebsensialCRM/1.0 (internal tool)" },
  });
  if (!res.ok) throw new Error("Gagal geocode kota via Nominatim");
  const data = (await res.json()) as Array<{
    boundingbox: [string, string, string, string];
  }>;
  if (!data.length) throw new Error(`Kota "${city}" tidak ditemukan`);

  const [south, north, west, east] = data[0].boundingbox.map(Number);
  return { south, north, west, east };
}

async function queryOverpass(query: string): Promise<any> {
  let lastError: unknown;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        // Overpass kota besar bisa lambat — kasih ruang, tapi tetap dibatasi
        // supaya tidak nyantol lewat batas timeout Vercel function.
        signal: AbortSignal.timeout(55_000),
      });
      if (!res.ok) throw new Error(`Overpass respond ${res.status}`);
      return await res.json();
    } catch (err) {
      lastError = err;
      continue; // coba endpoint mirror berikutnya
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Semua endpoint Overpass gagal");
}

function parseOverpassElements(elements: any[]): Omit<ScanResult, "alreadyImported">[] {
  return elements
    .filter((el) => el.tags?.name)
    .map((el) => {
      const tags = el.tags ?? {};
      const website = tags.website || tags["contact:website"] || null;
      const addressParts = [
        tags["addr:street"],
        tags["addr:housenumber"],
        tags["addr:suburb"],
      ].filter(Boolean);

      return {
        osmId: `${el.type}/${el.id}`,
        name: tags.name,
        category: tags.shop || tags.amenity || tags.leisure || tags.tourism || tags.craft || "lainnya",
        lat: el.lat ?? el.center?.lat,
        lon: el.lon ?? el.center?.lon,
        address: addressParts.length ? addressParts.join(", ") : null,
        phone: tags.phone || tags["contact:phone"] || null,
        website,
        hasWebsite: Boolean(website),
      };
    });
}

/**
 * Cache-first search: cek scan_cache dulu (TTL 24 jam). Kalau ada & masih
 * fresh -> langsung pakai itu, TIDAK hit Overpass. Ini yang bikin pencarian
 * kota yang sama jadi instan buat tim lain, dan tetap bisa jalan (pakai data
 * lama) kalau Overpass sedang down.
 */
export async function searchBusinesses(city: string, category: string, osmTag: string) {
  const cutoff = new Date(Date.now() - CACHE_TTL_HOURS * 60 * 60 * 1000);

  const cached = await db
    .select()
    .from(scanCache)
    .where(
      and(
        eq(scanCache.city, city.toLowerCase()),
        eq(scanCache.category, category),
        gt(scanCache.fetchedAt, cutoff)
      )
    )
    .limit(1);

  let rawResults: Omit<ScanResult, "alreadyImported">[];
  let fromCache = false;

  if (cached.length) {
    rawResults = cached[0].results as Omit<ScanResult, "alreadyImported">[];
    fromCache = true;
  } else {
    try {
      const bbox = await geocodeCity(city);
      const [key, value] = osmTag.split("=");
      const query = `
        [out:json][timeout:50];
        (
          node["${key}"="${value}"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
          way["${key}"="${value}"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
        );
        out center tags 200;
      `;
      const data = await queryOverpass(query);
      rawResults = parseOverpassElements(data.elements ?? []);

      await db.insert(scanCache).values({
        city: city.toLowerCase(),
        category,
        results: rawResults,
      });
    } catch (err) {
      // Overpass down & tidak ada cache sama sekali -> coba pakai cache basi
      // (lebih baik daripada gagal total, sesuai desain "cache-first").
      const stale = await db
        .select()
        .from(scanCache)
        .where(and(eq(scanCache.city, city.toLowerCase()), eq(scanCache.category, category)))
        .orderBy(scanCache.fetchedAt)
        .limit(1);

      if (stale.length) {
        rawResults = stale[0].results as Omit<ScanResult, "alreadyImported">[];
        fromCache = true;
      } else {
        throw err;
      }
    }
  }

  // Deteksi duplikat: tandai bisnis yang osm_id-nya sudah ada di Prospects
  const osmIds = rawResults.map((r) => r.osmId);
  const existing = osmIds.length
    ? await db.select({ osmId: prospects.osmId }).from(prospects)
    : [];
  const existingSet = new Set(existing.map((e) => e.osmId));

  const results: ScanResult[] = rawResults.map((r) => ({
    ...r,
    alreadyImported: existingSet.has(r.osmId),
  }));

  return { results, fromCache };
}

/** Fallback kalau nomor telepon kosong di data OSM: buka pencarian Google */
export function buildGoogleSearchFallbackUrl(businessName: string, city: string) {
  const q = `${businessName} ${city} nomor telepon`;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}
