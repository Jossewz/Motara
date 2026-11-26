import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { CountryCodeSchema, RidingUseSchema } from "@/core/schemas/motorcycle";
import { getCountryProfile } from "@/core/countries/registry";
import { convertCurrency } from "@/core/currency/converter";
import { evaluateErgonomics } from "@/core/ergonomics/calculator";
import { calculateRecommendationScore } from "@/core/recommendation/scorer";
import { fetchBikePage, normalizeAndValidateUrl } from "@/server/scraper/fetcher";
import { extractMotorcycleWithAi } from "@/server/ai/extractor";
import { getDb } from "@/server/db";
import { urlAnalyses } from "@/server/db/schema";

const AnalyzeRequestSchema = z.object({
  url: z.string().url(),
  country: CountryCodeSchema.default("CO"),
  heightCm: z.number().min(140).max(210).default(170),
  ridingUse: RidingUseSchema.default("city"),
  monthlyKm: z.number().min(50).max(10000).default(900),
  maxBudgetLocal: z.number().nonnegative().optional(),
});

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
        return NextResponse.json({
          cached: true,
          providerUsed: cached.providerUsed,
          extraction: cached.extractionPayload,
        });
      }
    }

    // 2. Descargar y limpiar contenido web
    const page = await fetchBikePage(normalizedUrl);

    // 3. Extraer estructura con LLM gratuito (Gemini -> Groq fallback)
    const { data, providerUsed } = await extractMotorcycleWithAi(page);

    // 4. Convertir precio origen a moneda local del usuario
    const sourceCurrency = data.detectedCurrency ?? countryProfile.defaultCurrency;
    const convertedBasePrice =
      data.rawPrice !== null
        ? convertCurrency(data.rawPrice, sourceCurrency, countryProfile.defaultCurrency)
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
      seatHeightMm: data.seatHeightMm,
      weightKg: data.weightKg,
      category: data.category,
      experienceLevel: "beginner",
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

    // 5. Guardar en caché 7 días si PostgreSQL está disponible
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
            extractionPayload: data as unknown as Record<string, unknown>,
            confidence: data.confidence,
            missingFields: data.missingFields,
            providerUsed,
            expiresAt,
          },
        });
    }

    return NextResponse.json({
      cached: false,
      providerUsed,
      fetchMethod: page.fetchMethod,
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
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error analizando la URL";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
