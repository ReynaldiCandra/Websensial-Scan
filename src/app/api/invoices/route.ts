import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, invoiceItems, settings } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { z } from "zod";

export async function GET() {
  const rows = await db.query.invoices.findMany({
    with: { items: true },
    orderBy: desc(invoices.createdAt),
  });
  return NextResponse.json({ data: rows });
}

const itemSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().positive().default(1),
  unitPrice: z.number().nonnegative(),
});

const createSchema = z.object({
  prospectId: z.string().uuid().optional(),
  clientName: z.string().min(1),
  clientAddress: z.string().optional(),
  serviceType: z.enum(["website", "meta_ads", "google_ads", "bundle"]),
  logoUrl: z.string().optional(),
  taxPercent: z.number().min(0).max(100).default(0),
  dueDate: z.string().datetime().optional(),
  notes: z.string().optional(),
  items: z.array(itemSchema).min(1),
});

async function nextInvoiceNumber() {
  const [{ prefix }] = (await db.select({ prefix: settings.invoicePrefix }).from(settings).limit(1)) ?? [
    { prefix: "INV" },
  ];
  const usedPrefix = prefix ?? "INV";

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(invoices);

  const year = new Date().getFullYear();
  const sequence = String((count ?? 0) + 1).padStart(4, "0");
  return `${usedPrefix}-${year}-${sequence}`;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { items, taxPercent, dueDate, ...rest } = parsed.data;

  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const tax = subtotal * (taxPercent / 100);
  const total = subtotal + tax;

  const invoiceNumber = await nextInvoiceNumber();

  const [invoice] = await db
    .insert(invoices)
    .values({
      ...rest,
      invoiceNumber,
      subtotal: subtotal.toString(),
      tax: tax.toString(),
      total: total.toString(),
      dueDate: dueDate ? new Date(dueDate) : undefined,
    })
    .returning();

  await db.insert(invoiceItems).values(
    items.map((i) => ({
      invoiceId: invoice.id,
      description: i.description,
      quantity: i.quantity.toString(),
      unitPrice: i.unitPrice.toString(),
    }))
  );

  return NextResponse.json({ data: invoice }, { status: 201 });
}
