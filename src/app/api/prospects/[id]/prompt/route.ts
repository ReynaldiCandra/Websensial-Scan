import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { prospects, audits, activities } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { generateWebsitePrompt } from "@/lib/prompt-generator";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;

  const [prospect] = await db.select().from(prospects).where(eq(prospects.id, id));
  if (!prospect) {
    return NextResponse.json({ error: "Prospect tidak ditemukan" }, { status: 404 });
  }

  const [latestAudit] = await db
    .select()
    .from(audits)
    .where(eq(audits.prospectId, id))
    .orderBy(desc(audits.createdAt))
    .limit(1);

  const prompt = generateWebsitePrompt(prospect, latestAudit ?? null);

  await db.insert(activities).values({
    prospectId: id,
    type: "prompt_generated",
    note: "Prompt website di-generate untuk dipakai di AI tool eksternal.",
  });

  return NextResponse.json({ data: { prompt } });
}
