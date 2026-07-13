import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildGoogleSearchFallbackUrl } from "@/lib/overpass";

const schema = z.object({
  businessName: z.string().min(1),
  city: z.string().min(1),
});

// Overpass/OSM sering tidak punya nomor telepon. Daripada scraping Google
// (rapuh & melanggar ToS), kita cukup buka tab pencarian yang sudah diarahkan
// supaya sales tinggal klik dan baca hasilnya sendiri.
export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const url = buildGoogleSearchFallbackUrl(parsed.data.businessName, parsed.data.city);
  return NextResponse.json({ data: { url } });
}
