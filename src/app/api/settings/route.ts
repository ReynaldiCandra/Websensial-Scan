import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

export async function GET() {
  const rows = await db.select().from(settings).limit(1);
  return NextResponse.json({ data: rows[0] ?? null });
}

const schema = z.object({
  agencyName: z.string().min(1).optional(),
  agencyAddress: z.string().optional(),
  agencyPhone: z.string().optional(),
  agencyEmail: z.string().email().optional().or(z.literal("")),
  logoUrl: z.string().optional(),
  invoicePrefix: z.string().optional(),
  bankDetails: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await db.select().from(settings).limit(1);

  if (existing.length === 0) {
    const [row] = await db
      .insert(settings)
      .values({ agencyName: "Websensial", ...parsed.data })
      .returning();
    return NextResponse.json({ data: row });
  }

  const [row] = await db
    .update(settings)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(settings.id, existing[0].id))
    .returning();

  return NextResponse.json({ data: row });
}
