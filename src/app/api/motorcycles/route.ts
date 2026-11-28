import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { countryListings, motorcycles } from "@/server/db/schema";
import { getCountryProfile } from "@/core/countries/registry";
import { CountryCodeSchema, ExperienceLevelSchema, RidingUseSchema } from "@/core/schemas/motorcycle";
import { evaluateErgonomics } from "@/core/ergonomics/calculator";
import { calculateRecommendationScore } from "@/core/recommendation/scorer";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;

  const country = CountryCodeSchema.catch("CO").parse(searchParams.get("country"));
  const heightCm = Number(searchParams.get("heightCm") ?? 170);
  const ridingUse = RidingUseSchema.catch("city").parse(searchParams.get("use"));
  const experience = ExperienceLevelSchema.catch("beginner").parse(searchParams.get("exp"));
  const monthlyKm = Number(searchParams.get("monthlyKm") ?? 900);
  const maxBudgetParam = searchParams.get("maxBudget");
  const maxBudgetLocal = maxBudgetParam ? Number(maxBudgetParam) : undefined;

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        error: "DATABASE_URL no configurada. Configura PostgreSQL y ejecuta npm run db:push && npm run db:seed.",
        country,
      },
      { status: 503 }
    );
  }

  const db = getDb();
  const profile = getCountryProfile(country);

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

  const enriched = rows.map(({ moto, listing }) => {
    const ergonomics = evaluateErgonomics({
      heightCm: Number.isFinite(heightCm) ? heightCm : 170,
      seatHeightMm: moto.seatHeightMm,
      weightKg: moto.weightKg,
      category: moto.category as Parameters<typeof evaluateErgonomics>[0]["category"],
      experienceLevel: experience,
    });

    const costs = profile.calculateOnRoadCosts({
      basePriceLocal: listing.basePrice,
      displacementCc: moto.displacementCc,
      fuelEfficiencyKmL: moto.fuelEfficiencyKmL ?? 32,
      monthlyKm,
    });

    const recommendation = calculateRecommendationScore({
      ergonomics,
      ridingUse,
      category: moto.category as Parameters<typeof calculateRecommendationScore>[0]["category"],
      displacementCc: moto.displacementCc,
      powerHp: moto.powerHp,
      weightKg: moto.weightKg,
      hasAbs: moto.hasAbs,
      hasCbs: moto.hasCbs,
      fuelEfficiencyKmL: moto.fuelEfficiencyKmL,
      totalOnRoadLocal: costs.totalOnRoad,
      maxBudgetLocal,
    });

    return {
      ...moto,
      listing,
      costs,
      ergonomics,
      recommendation,
    };
  });

  return NextResponse.json({
    country: profile.code,
    currency: profile.defaultCurrency,
    count: enriched.length,
    items: enriched,
  });
}
