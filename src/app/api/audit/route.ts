import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { audits } from "@/db/schema";
import { runWebsiteAudit } from "@/lib/pagespeed";

const schema = z.object({
  prospectId: z.string().uuid(),
  url: z.string().url(),
  strategy: z.enum(["mobile", "desktop"]).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await runWebsiteAudit(parsed.data.url, parsed.data.strategy ?? "mobile");

    const [row] = await db
      .insert(audits)
      .values({
        prospectId: parsed.data.prospectId,
        performanceScore: result.performanceScore,
        seoScore: result.seoScore,
        strategy: result.strategy,
        raw: result.raw as object,
      })
      .returning();

    return NextResponse.json({ data: row });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Audit gagal — PageSpeed Insights mungkin sedang rate-limit atau URL tidak bisa diakses.",
      },
      { status: 502 }
    );
  }
}
