import fs from "node:fs";
import path from "node:path";
import type { BikeCategory } from "../../core/schemas/motorcycle";
import { getDb } from "./index";
import { countryListings, exchangeRates, motorcycles } from "./schema";
import { FALLBACK_USD_RATES } from "../../core/currency/converter";

interface LegacyMoto {
  id: string;
  marca: string;
  modelo: string;
  categoria: string;
  cilindraje: number;
  precio_base: number;
  altura_asiento_mm?: number;
  peso_kg?: number;
  potencia_hp?: number;
  torque_nm?: number;
  frenos: string;
  alimentacion?: string;
  refrigeracion?: string;
  capacidad_tanque_gal?: number;
  consumo_km_gal?: number;
  imagen?: string;
  url_oficial?: string;
  ventajas?: string[];
  desventajas?: string[];
}

const LITERS_PER_GALLON = 3.78541;

function inferCategory(raw: string): BikeCategory {
  const lower = raw.toLowerCase();
  if (lower.includes("scooter")) return "scooter";
  if (lower.includes("enduro") || lower.includes("doble") || lower.includes("trail")) return "enduro_dual";
  if (lower.includes("clásica") || lower.includes("retro")) return "classic_retro";
  if (lower.includes("deportiva") || lower.includes("naked") || lower.includes("tech sport")) return "sport_naked";
  if (lower.includes("cruiser")) return "cruiser";
  if (lower.includes("touring")) return "touring";
  return "street";
}

function normalizeImagePath(raw?: string): string | null {
  if (!raw) return null;
  const filename = path.basename(raw);
  return `/images/motos/${filename}`;
}

async function seed() {
  const legacyPath = path.resolve(process.cwd(), "legacy", "motos_data.json");
  const rawJson = fs.readFileSync(legacyPath, "utf-8");
  const legacyMotos: LegacyMoto[] = JSON.parse(rawJson);

  const db = getDb();

  await db
    .insert(exchangeRates)
    .values({
      baseCurrency: "USD",
      ratesJson: FALLBACK_USD_RATES,
      source: "seed-fallback",
    })
    .onConflictDoNothing();

  for (const item of legacyMotos) {
    const brakesLower = item.frenos.toLowerCase();
    const tankLiters = item.capacidad_tanque_gal
      ? Number((item.capacidad_tanque_gal * LITERS_PER_GALLON).toFixed(2))
      : null;
    const kmPerLiter = item.consumo_km_gal
      ? Number((item.consumo_km_gal / LITERS_PER_GALLON).toFixed(2))
      : null;

    const [inserted] = await db
      .insert(motorcycles)
      .values({
        slug: item.id,
        brand: item.marca,
        model: item.modelo,
        category: inferCategory(item.categoria),
        categoryLabel: item.categoria,
        displacementCc: item.cilindraje,
        seatHeightMm: item.altura_asiento_mm ?? null,
        weightKg: item.peso_kg ?? null,
        powerHp: item.potencia_hp ?? null,
        torqueNm: item.torque_nm ?? null,
        brakes: item.frenos,
        hasAbs: brakesLower.includes("abs"),
        hasCbs: brakesLower.includes("cbs") || brakesLower.includes("sbt"),
        fuelSupply: item.alimentacion ?? null,
        cooling: item.refrigeracion ?? null,
        tankCapacityLiters: tankLiters,
        fuelEfficiencyKmL: kmPerLiter,
        imageUrl: normalizeImagePath(item.imagen),
        pros: item.ventajas ?? [],
        cons: item.desventajas ?? [],
        sourceType: "curated",
      })
      .onConflictDoUpdate({
        target: motorcycles.slug,
        set: {
          brand: item.marca,
          model: item.modelo,
          displacementCc: item.cilindraje,
          seatHeightMm: item.altura_asiento_mm ?? null,
          weightKg: item.peso_kg ?? null,
          powerHp: item.potencia_hp ?? null,
          torqueNm: item.torque_nm ?? null,
          brakes: item.frenos,
          imageUrl: normalizeImagePath(item.imagen),
          updatedAt: new Date(),
        },
      })
      .returning({ id: motorcycles.id });

    await db
      .insert(countryListings)
      .values({
        motorcycleId: inserted.id,
        countryCode: "CO",
        basePrice: item.precio_base,
        currency: "COP",
        officialUrl: item.url_oficial ?? "",
        isAvailable: true,
      })
      .onConflictDoUpdate({
        target: [countryListings.motorcycleId, countryListings.countryCode],
        set: {
          basePrice: item.precio_base,
          officialUrl: item.url_oficial ?? "",
          lastVerifiedAt: new Date(),
        },
      });
  }

  console.log(`Seed completado: ${legacyMotos.length} motocicletas migradas a PostgreSQL.`);
  process.exit(0);
}

seed().catch((error) => {
  console.error("Error ejecutando seed:", error);
  process.exit(1);
});
