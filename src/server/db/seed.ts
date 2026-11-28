import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  CountryCodeSchema,
  CurrencyCodeSchema,
  MotorcycleSpecsSchema,
} from "../../core/schemas/motorcycle";
import { FALLBACK_USD_RATES } from "../../core/currency/converter";
import { getDb } from "./index";
import { countryListings, exchangeRates, motorcycles } from "./schema";

const SeedListingSchema = z.object({
  slug: z.string().min(1),
  basePrice: z.number().int().positive(),
  currency: CurrencyCodeSchema,
  officialUrl: z.string().url(),
});

async function seed() {
  const seedDir = path.resolve(process.cwd(), "src", "server", "db", "seed-data");
  const motorcyclesPath = path.join(seedDir, "motorcycles.json");
  const listingsDir = path.join(seedDir, "listings");

  const rawMotorcycles = JSON.parse(fs.readFileSync(motorcyclesPath, "utf-8"));
  const validatedMotorcycles = z.array(MotorcycleSpecsSchema).parse(rawMotorcycles);

  const db = getDb();

  await db
    .insert(exchangeRates)
    .values({
      baseCurrency: "USD",
      ratesJson: FALLBACK_USD_RATES,
      source: "seed-fallback",
    })
    .onConflictDoNothing();

  const idBySlug = new Map<string, number>();

  for (const item of validatedMotorcycles) {
    const [upserted] = await db
      .insert(motorcycles)
      .values({
        slug: item.slug,
        brand: item.brand,
        model: item.model,
        category: item.category,
        categoryLabel: item.categoryLabel,
        displacementCc: item.displacementCc,
        seatHeightMm: item.seatHeightMm,
        weightKg: item.weightKg,
        powerHp: item.powerHp,
        torqueNm: item.torqueNm,
        brakes: item.brakes,
        hasAbs: item.hasAbs,
        hasCbs: item.hasCbs,
        fuelSupply: item.fuelSupply ?? null,
        cooling: item.cooling ?? null,
        tankCapacityLiters: item.tankCapacityLiters,
        fuelEfficiencyKmL: item.fuelEfficiencyKmL,
        imageUrl: item.imageUrl ?? null,
        pros: item.pros,
        cons: item.cons,
        sourceType: "curated",
      })
      .onConflictDoUpdate({
        target: motorcycles.slug,
        set: {
          brand: item.brand,
          model: item.model,
          category: item.category,
          categoryLabel: item.categoryLabel,
          displacementCc: item.displacementCc,
          seatHeightMm: item.seatHeightMm,
          weightKg: item.weightKg,
          powerHp: item.powerHp,
          torqueNm: item.torqueNm,
          brakes: item.brakes,
          hasAbs: item.hasAbs,
          hasCbs: item.hasCbs,
          fuelSupply: item.fuelSupply ?? null,
          cooling: item.cooling ?? null,
          tankCapacityLiters: item.tankCapacityLiters,
          fuelEfficiencyKmL: item.fuelEfficiencyKmL,
          imageUrl: item.imageUrl ?? null,
          pros: item.pros,
          cons: item.cons,
          sourceType: "curated",
          updatedAt: new Date(),
        },
      })
      .returning({ id: motorcycles.id });

    idBySlug.set(item.slug, upserted.id);
  }

  const listingFiles = fs
    .readdirSync(listingsDir)
    .filter((file) => file.endsWith(".json"))
    .sort();

  const listingCountsByCountry: Record<string, number> = {};

  for (const file of listingFiles) {
    const countryCode = CountryCodeSchema.parse(path.basename(file, ".json").toUpperCase());
    const rawListings = JSON.parse(fs.readFileSync(path.join(listingsDir, file), "utf-8"));
    const validatedListings = z.array(SeedListingSchema).parse(rawListings);

    for (const listing of validatedListings) {
      const motorcycleId = idBySlug.get(listing.slug);
      if (!motorcycleId) {
        throw new Error(
          `El slug "${listing.slug}" en ${file} no existe en motorcycles.json.`
        );
      }

      await db
        .insert(countryListings)
        .values({
          motorcycleId,
          countryCode,
          basePrice: listing.basePrice,
          currency: listing.currency,
          officialUrl: listing.officialUrl,
          isAvailable: true,
        })
        .onConflictDoUpdate({
          target: [countryListings.motorcycleId, countryListings.countryCode],
          set: {
            basePrice: listing.basePrice,
            currency: listing.currency,
            officialUrl: listing.officialUrl,
            isAvailable: true,
            lastVerifiedAt: new Date(),
          },
        });
    }

    listingCountsByCountry[countryCode] = validatedListings.length;
  }

  console.log(`Seed completado: ${validatedMotorcycles.length} motocicletas.`);
  for (const [code, count] of Object.entries(listingCountsByCountry)) {
    console.log(`- ${code}: ${count} listados`);
  }
  process.exit(0);
}

seed().catch((error) => {
  console.error("Error ejecutando seed:", error);
  process.exit(1);
});
