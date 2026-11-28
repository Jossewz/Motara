import { and, eq } from "drizzle-orm";
import type { CatalogMotorcycle } from "@/core/catalog/types";
import type {
  BikeCategory,
  CountryCode,
  CurrencyCode,
} from "@/core/schemas/motorcycle";
import { getDb } from "@/server/db";
import { countryListings, motorcycles } from "@/server/db/schema";

export async function getCatalogByCountry(
  country: CountryCode
): Promise<CatalogMotorcycle[]> {
  if (!process.env.DATABASE_URL) {
    return [];
  }

  const db = getDb();
  const rows = await db
    .select({
      moto: motorcycles,
      listing: countryListings,
    })
    .from(motorcycles)
    .innerJoin(
      countryListings,
      and(
        eq(countryListings.motorcycleId, motorcycles.id),
        eq(countryListings.countryCode, country)
      )
    );

  return rows.map(({ moto, listing }) => ({
    id: moto.id,
    slug: moto.slug,
    brand: moto.brand,
    model: moto.model,
    category: moto.category as BikeCategory,
    categoryLabel: moto.categoryLabel,
    displacementCc: moto.displacementCc,
    seatHeightMm: moto.seatHeightMm,
    weightKg: moto.weightKg,
    powerHp: moto.powerHp,
    torqueNm: moto.torqueNm,
    brakes: moto.brakes,
    hasAbs: moto.hasAbs,
    hasCbs: moto.hasCbs,
    fuelSupply: moto.fuelSupply ?? undefined,
    cooling: moto.cooling ?? undefined,
    tankCapacityLiters: moto.tankCapacityLiters,
    fuelEfficiencyKmL: moto.fuelEfficiencyKmL,
    imageUrl: moto.imageUrl ?? undefined,
    pros: moto.pros ?? [],
    cons: moto.cons ?? [],
    sourceType:
      moto.sourceType === "url_submission" ? "url_submission" : "curated",
    listing: {
      countryCode: listing.countryCode as CountryCode,
      basePrice: listing.basePrice,
      currency: listing.currency as CurrencyCode,
      officialUrl: listing.officialUrl,
      isAvailable: listing.isAvailable,
      lastVerifiedAt: listing.lastVerifiedAt
        ? listing.lastVerifiedAt.toISOString()
        : undefined,
    },
  }));
}
