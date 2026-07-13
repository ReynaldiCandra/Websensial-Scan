import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { prospects, activities, audits } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;

  const [prospect] = await db.select().from(prospects).where(eq(prospects.id, id));
  if (!prospect) {
    return NextResponse.json({ error: "Prospect tidak ditemukan" }, { status: 404 });
  }

  const [prospectActivities, prospectAudits] = await Promise.all([
    db.select().from(activities).where(eq(activities.prospectId, id)).orderBy(desc(activities.createdAt)),
    db.select().from(audits).where(eq(audits.prospectId, id)).orderBy(desc(audits.createdAt)),
  ]);

  return NextResponse.json({
    data: { ...prospect, activities: prospectActivities, audits: prospectAudits },
  });
}

const updateSchema = z.object({
  businessName: z.string().min(1).optional(),
  category: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  phoneSource: z.string().optional(),
  hasWebsite: z.boolean().optional(),
  websiteUrl: z.string().optional(),
  status: z.enum(["baru", "ditawari", "nego", "closing", "gagal"]).optional(),
  winLossReason: z.string().optional(),
  previewLink: z.string().optional(),
  serviceType: z.enum(["website", "meta_ads", "google_ads", "bundle"]).optional(),
  upsellOffered: z.boolean().optional(),
  followUpNextAt: z.string().datetime().optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const [existing] = await db.select().from(prospects).where(eq(prospects.id, id));
  if (!existing) {
    return NextResponse.json({ error: "Prospect tidak ditemukan" }, { status: 404 });
  }

  const { followUpNextAt, ...rest } = parsed.data;

  const [updated] = await db
    .update(prospects)
    .set({
      ...rest,
      followUpNextAt: followUpNextAt ? new Date(followUpNextAt) : undefined,
      updatedAt: new Date(),
    })
    .where(eq(prospects.id, id))
    .returning();

  if (parsed.data.status && parsed.data.status !== existing.status) {
    await db.insert(activities).values({
      prospectId: id,
      type: "status_change",
      note: `Status diubah dari "${existing.status}" ke "${parsed.data.status}"`,
    });
  }

  return NextResponse.json({ data: updated });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  await db.delete(prospects).where(eq(prospects.id, id));
  return NextResponse.json({ data: { id } });
}
