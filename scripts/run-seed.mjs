import { readFileSync } from "node:fs";
import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });

const url = process.env.DATABASE_URL || process.env.DIRECT_URL;
if (!url) {
  console.error("DATABASE_URL / DIRECT_URL tidak ditemukan di .env.local");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });
const seedPath = new URL("../drizzle/seed.sql", import.meta.url);
const seedSql = readFileSync(seedPath, "utf-8");

try {
  await sql.unsafe(seedSql);
  console.log("✅ Seed berhasil dijalankan.");
} catch (err) {
  console.error("❌ Seed gagal:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
