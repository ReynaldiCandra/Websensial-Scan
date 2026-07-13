import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { prospects, activities } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");

  const rows = status
    ? await db.select().from(prospects).where(eq(prospects.status, status as any)).orderBy(desc(prospects.createdAt))
    : await db.select().from(prospects).orderBy(desc(prospects.createdAt));

  return NextResponse.json({ data: rows });
}

const createSchema = z.object({
  businessName: z.string().min(1),
  category: z.string().optional(),
  city: z.string().min(1),
  address: z.string().optional(),
  phone: z.string().optional(),
  phoneSource: z.string().optional(),
  hasWebsite: z.boolean().optional(),
  websiteUrl: z.string().optional(),
  osmId: z.string().optional(),
  lat: z.number().optional(),
  lon: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const [row] = await db
    .insert(prospects)
    .values({
      ...parsed.data,
      lat: parsed.data.lat?.toString(),
      lon: parsed.data.lon?.toString(),
    })
    .returning();

  await db.insert(activities).values({
    prospectId: row.id,
    type: "note",
    note: "Prospect diimpor dari hasil scan Prospecting.",
  });

  return NextResponse.json({ data: row }, { status: 201 });
}
