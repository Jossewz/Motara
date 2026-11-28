import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { CatalogMotorcycle } from "@/core/catalog/types";
import { getCountryProfile } from "@/core/countries/registry";
import { convertCurrency } from "@/core/currency/converter";
import {
  CountryCodeSchema,
  CurrencyCodeSchema,
  ExperienceLevelSchema,
  MotorcycleSpecsSchema,
  RidingUseSchema,
  type BikeCategory,
  type CountryCode,
  type CurrencyCode,
} from "@/core/schemas/motorcycle";
import { evaluateErgonomics } from "@/core/ergonomics/calculator";
import { calculateRecommendationScore } from "@/core/recommendation/scorer";
import { getCatalogByCountry } from "@/server/catalog/getCatalogByCountry";
import { getDb } from "@/server/db";
import { countryListings, motorcycles, urlAnalyses } from "@/server/db/schema";

const CreateMotorcycleListingSchema = z.object({
  specs: MotorcycleSpecsSchema,
  country: CountryCodeSchema,
  basePrice: z.number().int().positive(),
  currency: CurrencyCodeSchema,
  officialUrl: z.string().url(),
  normalizedUrl: z.string().url().optional(),
});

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

    const basePriceLocal = convertCurrency(
      moto.listing.basePrice,
      moto.listing.currency,
      profile.defaultCurrency
    );

    const costs = profile.calculateOnRoadCosts({
      basePriceLocal,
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

export async function POST(req: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL no configurada. Configura PostgreSQL y ejecuta npm run db:push && npm run db:seed.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const input = CreateMotorcycleListingSchema.parse(body);

    const normalizedSlug = input.specs.slug
      .toLowerCase()
      .replace(/-url$/, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");

    if (normalizedSlug.length < 2) {
      return NextResponse.json(
        { error: "Slug de motocicleta inválido." },
        { status: 400 }
      );
    }

    const db = getDb();

    const [savedMoto] = await db
      .insert(motorcycles)
      .values({
        slug: normalizedSlug,
        brand: input.specs.brand,
        model: input.specs.model,
        category: input.specs.category,
        categoryLabel: input.specs.categoryLabel,
        displacementCc: input.specs.displacementCc,
        seatHeightMm: input.specs.seatHeightMm,
        weightKg: input.specs.weightKg,
        powerHp: input.specs.powerHp,
        torqueNm: input.specs.torqueNm,
        brakes: input.specs.brakes,
        hasAbs: input.specs.hasAbs,
        hasCbs: input.specs.hasCbs,
        fuelSupply: input.specs.fuelSupply ?? null,
        cooling: input.specs.cooling ?? null,
        tankCapacityLiters: input.specs.tankCapacityLiters,
        fuelEfficiencyKmL: input.specs.fuelEfficiencyKmL,
        imageUrl: input.specs.imageUrl ?? null,
        pros: input.specs.pros,
        cons: input.specs.cons,
        sourceType: "url_submission",
      })
      .onConflictDoUpdate({
        target: motorcycles.slug,
        set: {
          brand: input.specs.brand,
          model: input.specs.model,
          category: input.specs.category,
          categoryLabel: input.specs.categoryLabel,
          displacementCc: input.specs.displacementCc,
          seatHeightMm: input.specs.seatHeightMm,
          weightKg: input.specs.weightKg,
          powerHp: input.specs.powerHp,
          torqueNm: input.specs.torqueNm,
          brakes: input.specs.brakes,
          hasAbs: input.specs.hasAbs,
          hasCbs: input.specs.hasCbs,
          fuelSupply: input.specs.fuelSupply ?? null,
          cooling: input.specs.cooling ?? null,
          tankCapacityLiters: input.specs.tankCapacityLiters,
          fuelEfficiencyKmL: input.specs.fuelEfficiencyKmL,
          imageUrl: input.specs.imageUrl ?? null,
          pros: input.specs.pros,
          cons: input.specs.cons,
          updatedAt: new Date(),
        },
      })
      .returning();

    const now = new Date();
    const [savedListing] = await db
      .insert(countryListings)
      .values({
        motorcycleId: savedMoto.id,
        countryCode: input.country,
        basePrice: input.basePrice,
        currency: input.currency,
        officialUrl: input.officialUrl,
        isAvailable: true,
        lastVerifiedAt: now,
      })
      .onConflictDoUpdate({
        target: [countryListings.motorcycleId, countryListings.countryCode],
        set: {
          basePrice: input.basePrice,
          currency: input.currency,
          officialUrl: input.officialUrl,
          isAvailable: true,
          lastVerifiedAt: now,
        },
      })
      .returning();

    if (input.normalizedUrl) {
      await db
        .update(urlAnalyses)
        .set({ motorcycleId: savedMoto.id })
        .where(eq(urlAnalyses.normalizedUrl, input.normalizedUrl));
    }

    const item: CatalogMotorcycle = {
      id: savedMoto.id,
      slug: savedMoto.slug,
      brand: savedMoto.brand,
      model: savedMoto.model,
      category: savedMoto.category as BikeCategory,
      categoryLabel: savedMoto.categoryLabel,
      displacementCc: savedMoto.displacementCc,
      seatHeightMm: savedMoto.seatHeightMm,
      weightKg: savedMoto.weightKg,
      powerHp: savedMoto.powerHp,
      torqueNm: savedMoto.torqueNm,
      brakes: savedMoto.brakes,
      hasAbs: savedMoto.hasAbs,
      hasCbs: savedMoto.hasCbs,
      fuelSupply: savedMoto.fuelSupply ?? undefined,
      cooling: savedMoto.cooling ?? undefined,
      tankCapacityLiters: savedMoto.tankCapacityLiters,
      fuelEfficiencyKmL: savedMoto.fuelEfficiencyKmL,
      imageUrl: savedMoto.imageUrl ?? undefined,
      pros: savedMoto.pros ?? [],
      cons: savedMoto.cons ?? [],
      sourceType:
        savedMoto.sourceType === "url_submission" ? "url_submission" : "curated",
      listing: {
        countryCode: savedListing.countryCode as CountryCode,
        basePrice: savedListing.basePrice,
        currency: savedListing.currency as CurrencyCode,
        officialUrl: savedListing.officialUrl,
        isAvailable: savedListing.isAvailable,
        lastVerifiedAt: savedListing.lastVerifiedAt.toISOString(),
      },
    };

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error guardando la motocicleta en el catálogo.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
