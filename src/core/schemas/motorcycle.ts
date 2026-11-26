import { z } from "zod";

export const CountryCodeSchema = z.enum(["CO", "MX", "PE", "CL"]);
export type CountryCode = z.infer<typeof CountryCodeSchema>;

export const CurrencyCodeSchema = z.enum(["COP", "MXN", "PEN", "CLP", "USD", "EUR"]);
export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;

export const LocaleSchema = z.enum(["es", "en"]);
export type AppLocale = z.infer<typeof LocaleSchema>;

export const RidingUseSchema = z.enum([
  "city",
  "work",
  "highway",
  "adventure",
  "first_bike",
]);
export type RidingUse = z.infer<typeof RidingUseSchema>;

export const ExperienceLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export type ExperienceLevel = z.infer<typeof ExperienceLevelSchema>;

export const BikeCategorySchema = z.enum([
  "street",
  "sport_naked",
  "classic_retro",
  "scooter",
  "enduro_dual",
  "cruiser",
  "touring",
]);
export type BikeCategory = z.infer<typeof BikeCategorySchema>;

export const RiderProfileSchema = z.object({
  heightCm: z.number().min(140).max(210),
  inseamMm: z.number().min(550).max(1050).optional(),
  ridingUse: RidingUseSchema,
  experienceLevel: ExperienceLevelSchema.default("beginner"),
  maxBudgetLocal: z.number().nonnegative().optional(),
  monthlyKm: z.number().min(50).max(10000).default(900),
  country: CountryCodeSchema,
  displayCurrency: CurrencyCodeSchema.optional(),
});
export type RiderProfile = z.infer<typeof RiderProfileSchema>;

export const MotorcycleSpecsSchema = z.object({
  slug: z.string().min(2),
  brand: z.string().min(1),
  model: z.string().min(1),
  category: BikeCategorySchema,
  categoryLabel: z.string().min(1),
  displacementCc: z.number().positive(),
  seatHeightMm: z.number().min(550).max(1000).nullable(),
  weightKg: z.number().min(60).max(450).nullable(),
  powerHp: z.number().positive().nullable(),
  torqueNm: z.number().positive().nullable(),
  brakes: z.string().min(1),
  hasAbs: z.boolean().default(false),
  hasCbs: z.boolean().default(false),
  fuelSupply: z.string().optional(),
  cooling: z.string().optional(),
  tankCapacityLiters: z.number().positive().nullable(),
  fuelEfficiencyKmL: z.number().positive().nullable(),
  imageUrl: z.string().optional(),
  pros: z.array(z.string()).default([]),
  cons: z.array(z.string()).default([]),
});
export type MotorcycleSpecs = z.infer<typeof MotorcycleSpecsSchema>;

export const UrlExtractionSchema = z.object({
  brand: z.string().min(1),
  model: z.string().min(1),
  category: BikeCategorySchema,
  categoryLabel: z.string().min(1),
  displacementCc: z.number().positive(),
  rawPrice: z.number().nonnegative().nullable(),
  detectedCurrency: CurrencyCodeSchema.nullable(),
  detectedCountry: CountryCodeSchema.nullable(),
  seatHeightMm: z.number().min(550).max(1000).nullable(),
  weightKg: z.number().min(60).max(450).nullable(),
  powerHp: z.number().positive().nullable(),
  torqueNm: z.number().positive().nullable(),
  brakes: z.string().min(1),
  hasAbs: z.boolean(),
  hasCbs: z.boolean(),
  fuelSupply: z.string().nullable(),
  cooling: z.string().nullable(),
  tankCapacityLiters: z.number().positive().nullable(),
  fuelEfficiencyKmL: z.number().positive().nullable(),
  imageUrl: z.string().nullable(),
  pros: z.array(z.string()).max(5),
  cons: z.array(z.string()).max(5),
  confidence: z.number().min(0).max(1),
  missingFields: z.array(z.string()),
});
export type UrlExtractionResult = z.infer<typeof UrlExtractionSchema>;
