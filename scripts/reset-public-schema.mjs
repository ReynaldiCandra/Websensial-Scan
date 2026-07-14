import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });

const url = process.env.DATABASE_URL || process.env.DIRECT_URL;
if (!url) {
  console.error("DATABASE_URL / DIRECT_URL tidak ditemukan di .env.local");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });

try {
  console.log("Menghapus schema public (dan semua isinya)...");
  await sql.unsafe(`
    drop schema public cascade;
    create schema public;
    grant all on schema public to postgres;
    grant all on schema public to public;
  `);
  console.log("✅ Schema public sudah bersih.");
} catch (err) {
  console.error("❌ Gagal:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
