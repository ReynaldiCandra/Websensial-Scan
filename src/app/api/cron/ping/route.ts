import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

// Dipanggil Vercel Cron tiap hari (lihat vercel.json). Supabase free tier
// auto-pause kalau 7 hari tanpa aktivitas — query kecil ini cukup untuk
// dianggap "aktivitas" dan mencegah itu.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await db.execute(sql`select 1`);

  return NextResponse.json({ ok: true, pingedAt: new Date().toISOString() });
}
