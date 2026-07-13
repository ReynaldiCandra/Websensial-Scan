import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { waTemplates } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

export async function GET() {
  const rows = await db.select().from(waTemplates).orderBy(desc(waTemplates.createdAt));
  return NextResponse.json({ data: rows });
}

const createSchema = z.object({
  name: z.string().min(1),
  content: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const [row] = await db.insert(waTemplates).values(parsed.data).returning();
  return NextResponse.json({ data: row }, { status: 201 });
}

const updateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  const [row] = await db.update(waTemplates).set(rest).where(eq(waTemplates.id, id)).returning();
  return NextResponse.json({ data: row });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id wajib diisi" }, { status: 400 });

  await db.delete(waTemplates).where(eq(waTemplates.id, id));
  return NextResponse.json({ data: { id } });
}
