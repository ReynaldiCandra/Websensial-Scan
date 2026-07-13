import {
  pgTable,
  uuid,
  text,
  varchar,
  boolean,
  integer,
  numeric,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const pipelineStatusEnum = pgEnum("pipeline_status", [
  "baru",
  "ditawari",
  "nego",
  "closing",
  "gagal",
]);

export const serviceTypeEnum = pgEnum("service_type", [
  "website",
  "meta_ads",
  "google_ads",
  "bundle",
]);

export const activityTypeEnum = pgEnum("activity_type", [
  "wa_sent",
  "call",
  "note",
  "status_change",
  "prompt_generated",
  "preview_sent",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "sent",
  "paid",
  "overdue",
]);

// ---------------------------------------------------------------------------
// Prospecting cache — hasil Overpass API di-cache 24 jam per (kota, kategori)
// ---------------------------------------------------------------------------

export const scanCache = pgTable("scan_cache", {
  id: uuid("id").primaryKey().defaultRandom(),
  city: varchar("city", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }).notNull(),
  // hasil mentah dari Overpass, disimpan supaya query kota+kategori yang
  // sama tidak perlu hit API eksternal lagi selama masih < 24 jam
  results: jsonb("results").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Prospects
// ---------------------------------------------------------------------------

export const prospects = pgTable("prospects", {
  id: uuid("id").primaryKey().defaultRandom(),

  businessName: varchar("business_name", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }),
  city: varchar("city", { length: 255 }).notNull(),
  address: text("address"),

  // Diisi manual atau lewat tombol "cari otomatis" (Google fallback) kalau
  // data OSM tidak punya nomor telepon
  phone: varchar("phone", { length: 50 }),
  phoneSource: varchar("phone_source", { length: 20 }).default("osm"), // osm | manual | google_fallback

  hasWebsite: boolean("has_website").default(false).notNull(),
  websiteUrl: text("website_url"),

  // Sumber OSM asli, dipakai untuk deteksi duplikat saat scan ulang
  osmId: varchar("osm_id", { length: 100 }),
  lat: numeric("lat", { precision: 10, scale: 7 }),
  lon: numeric("lon", { precision: 10, scale: 7 }),

  status: pipelineStatusEnum("status").default("baru").notNull(),
  winLossReason: text("win_loss_reason"),

  // Link hasil akhir (demo website) yang ditempel manual dari Prompt Generator
  previewLink: text("preview_link"),

  // Upsell / recurring revenue tracking (Fase 3, kolomnya disiapkan dari awal)
  serviceType: serviceTypeEnum("service_type"),
  upsellOffered: boolean("upsell_offered").default(false).notNull(),
  upsellClosedAt: timestamp("upsell_closed_at", { withTimezone: true }),

  followUpNextAt: timestamp("follow_up_next_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const prospectsRelations = relations(prospects, ({ many }) => ({
  activities: many(activities),
  audits: many(audits),
  invoices: many(invoices),
}));

// ---------------------------------------------------------------------------
// Website audit (PageSpeed Insights) — hanya untuk prospect yang sudah punya website
// ---------------------------------------------------------------------------

export const audits = pgTable("audits", {
  id: uuid("id").primaryKey().defaultRandom(),
  prospectId: uuid("prospect_id")
    .notNull()
    .references(() => prospects.id, { onDelete: "cascade" }),

  performanceScore: integer("performance_score"), // 0-100
  seoScore: integer("seo_score"), // 0-100
  strategy: varchar("strategy", { length: 20 }).default("mobile"), // mobile | desktop

  raw: jsonb("raw"), // simpan payload PageSpeed lengkap untuk talking-point sales
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditsRelations = relations(audits, ({ one }) => ({
  prospect: one(prospects, {
    fields: [audits.prospectId],
    references: [prospects.id],
  }),
}));

// ---------------------------------------------------------------------------
// WA Templates
// ---------------------------------------------------------------------------

export const waTemplates = pgTable("wa_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  // Pakai placeholder {{nama_bisnis}}, {{kota}}, {{kategori}} — auto-fill saat dikirim
  content: text("content").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Activities — log semua interaksi, jadi bahan Closing Rate Analytics (Fase 2)
// ---------------------------------------------------------------------------

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  prospectId: uuid("prospect_id")
    .notNull()
    .references(() => prospects.id, { onDelete: "cascade" }),

  type: activityTypeEnum("type").notNull(),
  templateId: uuid("template_id").references(() => waTemplates.id, {
    onDelete: "set null",
  }),
  note: text("note"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const activitiesRelations = relations(activities, ({ one }) => ({
  prospect: one(prospects, {
    fields: [activities.prospectId],
    references: [prospects.id],
  }),
  template: one(waTemplates, {
    fields: [activities.templateId],
    references: [waTemplates.id],
  }),
}));

// ---------------------------------------------------------------------------
// Invoices — input manual, di-generate jadi PDF white-label
// ---------------------------------------------------------------------------

export const invoices = pgTable("invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoiceNumber: varchar("invoice_number", { length: 50 }).notNull().unique(),

  prospectId: uuid("prospect_id").references(() => prospects.id, {
    onDelete: "set null",
  }),
  clientName: varchar("client_name", { length: 255 }).notNull(),
  clientAddress: text("client_address"),

  serviceType: serviceTypeEnum("service_type").notNull(),
  status: invoiceStatusEnum("status").default("draft").notNull(),

  // White-label: logo bisa beda per invoice/klien, override dari default agency
  logoUrl: text("logo_url"),

  subtotal: numeric("subtotal", { precision: 14, scale: 2 }).notNull().default("0"),
  tax: numeric("tax", { precision: 14, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 14, scale: 2 }).notNull().default("0"),

  issueDate: timestamp("issue_date", { withTimezone: true }).defaultNow().notNull(),
  dueDate: timestamp("due_date", { withTimezone: true }),
  notes: text("notes"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const invoicesRelations = relations(invoices, ({ many, one }) => ({
  items: many(invoiceItems),
  prospect: one(prospects, {
    fields: [invoices.prospectId],
    references: [prospects.id],
  }),
}));

export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoiceId: uuid("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull().default("1"),
  unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
});

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
}));

// ---------------------------------------------------------------------------
// Settings — profil agency (single row, dipakai default logo/nama di invoice)
// ---------------------------------------------------------------------------

export const settings = pgTable("settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  agencyName: varchar("agency_name", { length: 255 }).notNull().default("Websensial"),
  agencyAddress: text("agency_address"),
  agencyPhone: varchar("agency_phone", { length: 50 }),
  agencyEmail: varchar("agency_email", { length: 255 }),
  logoUrl: text("logo_url"),
  invoicePrefix: varchar("invoice_prefix", { length: 20 }).default("INV"),
  bankDetails: text("bank_details"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Prospect = typeof prospects.$inferSelect;
export type NewProspect = typeof prospects.$inferInsert;
export type Activity = typeof activities.$inferSelect;
export type Audit = typeof audits.$inferSelect;
export type WaTemplate = typeof waTemplates.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type Settings = typeof settings.$inferSelect;
