import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

config({ path: ".env.local" });

if (!process.env.DIRECT_URL && !process.env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL atau DIRECT_URL di .env.local sebelum menjalankan drizzle-kit.");
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: (process.env.DIRECT_URL || process.env.DATABASE_URL) as string,
  },
  schemaFilter: ["public"],
  verbose: true,
  strict: true,
});
