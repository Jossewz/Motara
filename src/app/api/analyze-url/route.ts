import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import {
  CountryCodeSchema,
  ExperienceLevelSchema,
  RidingUseSchema,
  UrlExtractionSchema,
  type UrlExtractionResult,
} from "@/core/schemas/motorcycle";
import { getCountryProfile } from "@/core/countries/registry";
import type { CountryProfile } from "@/core/countries/types";
import { convertCurrency } from "@/core/currency/converter";
import { evaluateErgonomics } from "@/core/ergonomics/calculator";
import { calculateRecommendationScore } from "@/core/recommendation/scorer";
import {
  fetchBikePage,
  normalizeAndValidateUrl,
} from "@/server/scraper/fetcher";
import { extractMotorcycleWithAi } from "@/server/ai/extractor";
import { getDb } from "@/server/db";
import { urlAnalyses } from "@/server/db/schema";

const AnalyzeRequestSchema = z.object({
  url: z.string().url(),
  country: CountryCodeSchema.default("CO"),
  heightCm: z.number().min(140).max(210).default(170),
  inseamMm: z.number().min(550).max(1050).optional(),
  ridingUse: RidingUseSchema.default("city"),
  experienceLevel: ExperienceLevelSchema.default("beginner"),
  monthlyKm: z.number().min(50).max(10000).default(900),
  maxBudgetLocal: z.number().nonnegative().optional(),
});

type AnalyzeInput = z.infer<typeof AnalyzeRequestSchema>;

function buildAnalysisResponse(
  data: UrlExtractionResult,
  input: AnalyzeInput,
  countryProfile: CountryProfile,
  meta: {
    cached: boolean;
    providerUsed: string;
    fetchMethod?: "direct" | "jina";
    normalizedUrl: string;
  }
) {
  const sourceCurrency = data.detectedCurrency ?? countryProfile.defaultCurrency;
  const convertedBasePrice =
    data.rawPrice !== null
      ? convertCurrency(
          data.rawPrice,
          sourceCurrency,
          countryProfile.defaultCurrency
        )
      : null;

  const costs =
    convertedBasePrice !== null
      ? countryProfile.calculateOnRoadCosts({
          basePriceLocal: convertedBasePrice,
          displacementCc: data.displacementCc,
          fuelEfficiencyKmL: data.fuelEfficiencyKmL ?? 32,
          monthlyKm: input.monthlyKm,
        })
      : null;

  const ergonomics = evaluateErgonomics({
    heightCm: input.heightCm,
    inseamMm: input.inseamMm,
    seatHeightMm: data.seatHeightMm,
    weightKg: data.weightKg,
    category: data.category,
    experienceLevel: input.experienceLevel,
  });

  const recommendation = calculateRecommendationScore({
    ergonomics,
    ridingUse: input.ridingUse,
    category: data.category,
    displacementCc: data.displacementCc,
    powerHp: data.powerHp,
    weightKg: data.weightKg,
    hasAbs: data.hasAbs,
    hasCbs: data.hasCbs,
    fuelEfficiencyKmL: data.fuelEfficiencyKmL,
    totalOnRoadLocal: costs?.totalOnRoad ?? null,
    maxBudgetLocal: input.maxBudgetLocal,
  });

  return {
    cached: meta.cached,
    providerUsed: meta.providerUsed,
    fetchMethod: meta.fetchMethod ?? "direct",
    normalizedUrl: meta.normalizedUrl,
    extraction: data,
    conversion: {
      sourcePrice: data.rawPrice,
      sourceCurrency,
      localCurrency: countryProfile.defaultCurrency,
      convertedBasePrice,
    },
    costs,
    ergonomics,
    recommendation,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = AnalyzeRequestSchema.parse(body);
    const normalizedUrl = normalizeAndValidateUrl(input.url);
    const countryProfile = getCountryProfile(input.country);

    // 1. Revisar caché en PostgreSQL si está configurado
    if (process.env.DATABASE_URL) {
      const db = getDb();
      const [cached] = await db
        .select()
        .from(urlAnalyses)
        .where(eq(urlAnalyses.normalizedUrl, normalizedUrl))
        .limit(1);

      if (cached && cached.expiresAt > new Date()) {
        const parsedCached = UrlExtractionSchema.safeParse(
          cached.extractionPayload
        );
        if (parsedCached.success) {
          return NextResponse.json(
            buildAnalysisResponse(parsedCached.data, input, countryProfile, {
              cached: true,
              providerUsed: cached.providerUsed,
              normalizedUrl,
            })
          );
        }
      }
    }

    // 2. Descargar y limpiar contenido web
    const page = await fetchBikePage(normalizedUrl);

    // 3. Extraer estructura con LLM gratuito (Gemini -> Groq fallback)
    const { data, providerUsed } = await extractMotorcycleWithAi(page);

    // 4. Guardar en caché 7 días si PostgreSQL está disponible
    if (process.env.DATABASE_URL) {
      const db = getDb();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await db
        .insert(urlAnalyses)
        .values({
          normalizedUrl,
          rawPrice: data.rawPrice,
          detectedCurrency: data.detectedCurrency,
          detectedCountry: data.detectedCountry,
          extractionPayload: data as unknown as Record<string, unknown>,
          confidence: data.confidence,
          missingFields: data.missingFields,
          providerUsed,
          expiresAt,
        })
        .onConflictDoUpdate({
          target: urlAnalyses.normalizedUrl,
          set: {
            rawPrice: data.rawPrice,
            detectedCurrency: data.detectedCurrency,
            detectedCountry: data.detectedCountry,
            extractionPayload: data as unknown as Record<string, unknown>,
            confidence: data.confidence,
            missingFields: data.missingFields,
            providerUsed,
            expiresAt,
          },
        });
    }

    return NextResponse.json(
      buildAnalysisResponse(data, input, countryProfile, {
        cached: false,
        providerUsed,
        fetchMethod: page.fetchMethod,
        normalizedUrl,
      })
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error analizando la URL";
    if (message.includes("No hay proveedores LLM configurados")) {
      return NextResponse.json(
        {
          code: "NO_AI_KEY",
          error:
            "Para analizar URLs en vivo configura GEMINI_API_KEY o GROQ_API_KEY en tu archivo .env.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
