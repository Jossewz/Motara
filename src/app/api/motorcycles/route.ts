import { NextRequest, NextResponse } from "next/server";
import { getCountryProfile } from "@/core/countries/registry";
import {
  CountryCodeSchema,
  ExperienceLevelSchema,
  RidingUseSchema,
} from "@/core/schemas/motorcycle";
import { evaluateErgonomics } from "@/core/ergonomics/calculator";
import { calculateRecommendationScore } from "@/core/recommendation/scorer";
import { getCatalogByCountry } from "@/server/catalog/getCatalogByCountry";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;

  const country = CountryCodeSchema.catch("CO").parse(
    searchParams.get("country")
  );
  const heightCm = Number(searchParams.get("heightCm") ?? 170);
  const inseamParam = searchParams.get("inseamMm");
  const parsedInseam = inseamParam ? Number(inseamParam) : undefined;
  const inseamMm =
    parsedInseam !== undefined && Number.isFinite(parsedInseam)
      ? parsedInseam
      : undefined;
  const ridingUse = RidingUseSchema.catch("city").parse(
    searchParams.get("use")
  );
  const experience = ExperienceLevelSchema.catch("beginner").parse(
    searchParams.get("exp")
  );
  const monthlyKm = Number(searchParams.get("monthlyKm") ?? 900);
  const maxBudgetParam = searchParams.get("maxBudget");
  const maxBudgetLocal = maxBudgetParam ? Number(maxBudgetParam) : undefined;

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL no configurada. Configura PostgreSQL y ejecuta npm run db:push && npm run db:seed.",
        country,
      },
      { status: 503 }
    );
  }

  const profile = getCountryProfile(country);
  const catalog = await getCatalogByCountry(country);

  const enriched = catalog.map((moto) => {
    const ergonomics = evaluateErgonomics({
      heightCm: Number.isFinite(heightCm) ? heightCm : 170,
      inseamMm,
      seatHeightMm: moto.seatHeightMm,
      weightKg: moto.weightKg,
      category: moto.category,
      experienceLevel: experience,
    });

    const costs = profile.calculateOnRoadCosts({
      basePriceLocal: moto.listing.basePrice,
      displacementCc: moto.displacementCc,
      fuelEfficiencyKmL: moto.fuelEfficiencyKmL ?? 32,
      monthlyKm: Number.isFinite(monthlyKm) ? monthlyKm : 900,
    });

    const recommendation = calculateRecommendationScore({
      ergonomics,
      ridingUse,
      category: moto.category,
      displacementCc: moto.displacementCc,
      powerHp: moto.powerHp,
      weightKg: moto.weightKg,
      hasAbs: moto.hasAbs,
      hasCbs: moto.hasCbs,
      fuelEfficiencyKmL: moto.fuelEfficiencyKmL,
      totalOnRoadLocal: costs.totalOnRoad,
      maxBudgetLocal:
        maxBudgetLocal !== undefined && Number.isFinite(maxBudgetLocal)
          ? maxBudgetLocal
          : undefined,
    });

    return {
      ...moto,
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
