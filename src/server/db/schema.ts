import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Catálogo físico canónico de motocicletas (independiente de país y estatura).
 */
export const motorcycles = pgTable(
  "motorcycles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    category: text("category").notNull(), // BikeCategory enum
    categoryLabel: text("category_label").notNull(),
    displacementCc: real("displacement_cc").notNull(),
    seatHeightMm: integer("seat_height_mm"),
    weightKg: real("weight_kg"),
    powerHp: real("power_hp"),
    torqueNm: real("torque_nm"),
    brakes: text("brakes").notNull(),
    hasAbs: boolean("has_abs").notNull().default(false),
    hasCbs: boolean("has_cbs").notNull().default(false),
    fuelSupply: text("fuel_supply"),
    cooling: text("cooling"),
    tankCapacityLiters: real("tank_capacity_liters"),
    fuelEfficiencyKmL: real("fuel_efficiency_km_l"),
    imageUrl: text("image_url"),
    pros: jsonb("pros").$type<string[]>().notNull().default([]),
    cons: jsonb("cons").$type<string[]>().notNull().default([]),
    sourceType: text("source_type").notNull().default("curated"), // curated | url_submission
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("motorcycles_slug_idx").on(table.slug),
    index("motorcycles_brand_idx").on(table.brand),
  ]
);

/**
 * Precios y URLs oficiales por país.
 */
export const countryListings = pgTable(
  "country_listings",
  {
    id: serial("id").primaryKey(),
    motorcycleId: integer("motorcycle_id")
      .notNull()
      .references(() => motorcycles.id, { onDelete: "cascade" }),
    countryCode: text("country_code").notNull(), // CO | MX | PE | CL
    basePrice: integer("base_price").notNull(),
    currency: text("currency").notNull(), // COP | MXN | PEN | CLP | USD
    officialUrl: text("official_url").notNull(),
    isAvailable: boolean("is_available").notNull().default(true),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("country_listings_moto_country_idx").on(table.motorcycleId, table.countryCode),
  ]
);

/**
 * Caché de análisis de URLs enviadas por usuarios para evitar re-scrapear ni consumir cuota LLM repetida.
 */
export const urlAnalyses = pgTable(
  "url_analyses",
  {
    id: serial("id").primaryKey(),
    normalizedUrl: text("normalized_url").notNull(),
    motorcycleId: integer("motorcycle_id").references(() => motorcycles.id, {
      onDelete: "set null",
    }),
    rawPrice: integer("raw_price"),
    detectedCurrency: text("detected_currency"),
    detectedCountry: text("detected_country"),
    extractionPayload: jsonb("extraction_payload").$type<Record<string, unknown>>().notNull(),
    confidence: real("confidence").notNull().default(0),
    missingFields: jsonb("missing_fields").$type<string[]>().notNull().default([]),
    providerUsed: text("provider_used").notNull(), // deterministic | gemini | groq
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("url_analyses_url_idx").on(table.normalizedUrl)]
);

/**
 * Tasas de cambio cacheadas en base a 1 USD.
 */
export const exchangeRates = pgTable("exchange_rates", {
  id: serial("id").primaryKey(),
  baseCurrency: text("base_currency").notNull().default("USD"),
  ratesJson: jsonb("rates_json").$type<Record<string, number>>().notNull(),
  source: text("source").notNull().default("fallback"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
