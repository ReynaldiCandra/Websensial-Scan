import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __wsql: postgres.Sql | undefined;
}

// Pakai Supabase "Transaction pooler" connection string (port 6543) di
// DATABASE_URL, BUKAN "Direct connection" — Direct connection Supabase
// IPv6-only dan itu penyebab `drizzle-kit push` macet total di project lama.
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL belum di-set. Cek .env.local, dan pastikan pakai connection string mode 'Transaction pooler' dari Supabase (bukan Direct Connection)."
  );
}

// Reuse koneksi di dev (hot reload) supaya tidak buka koneksi baru tiap save
const client =
  globalThis.__wsql ??
  postgres(connectionString, {
    prepare: false, // wajib false untuk pooler mode transaction
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__wsql = client;
}

export const db = drizzle(client, { schema });
