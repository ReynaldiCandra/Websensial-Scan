import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchBusinesses } from "@/lib/overpass";

// Overpass untuk kota besar bisa lambat — extend dari default Vercel (10s)
// ke batas maksimal yang diizinkan Hobby plan.
export const maxDuration = 60;

const schema = z.object({
  city: z.string().min(2),
  category: z.string().min(1),
  osmTag: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const { results, fromCache } = await searchBusinesses(
      parsed.data.city,
      parsed.data.category,
      parsed.data.osmTag
    );
    return NextResponse.json({ data: results, fromCache });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mencari bisnis. Overpass API mungkin sedang down dan tidak ada cache tersedia untuk kota ini.",
      },
      { status: 502 }
    );
  }
}
