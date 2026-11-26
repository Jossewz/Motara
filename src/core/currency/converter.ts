import type { CurrencyCode } from "../schemas/motorcycle";
import type { FuelUnit } from "../countries/types";

const LITERS_PER_US_GALLON = 3.78541;

/**
 * Tasas de respaldo respecto a 1 USD cuando la API externa no está disponible o aún no sincroniza.
 */
export const FALLBACK_USD_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  COP: 4250,
  MXN: 20.2,
  PEN: 3.75,
  CLP: 970,
  EUR: 0.94,
};

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  ratesFromUsd: Record<string, number> = FALLBACK_USD_RATES
): number {
  if (from === to) return amount;
  const fromRate = ratesFromUsd[from] ?? FALLBACK_USD_RATES[from];
  const toRate = ratesFromUsd[to] ?? FALLBACK_USD_RATES[to];
  if (!fromRate || !toRate) return amount;

  const usdAmount = amount / fromRate;
  return Math.round(usdAmount * toRate);
}

export function formatMoney(amount: number, currency: CurrencyCode, locale = "es-CO"): string {
  const zeroDecimals = currency === "COP" || currency === "CLP";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: zeroDecimals ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatFuelEfficiency(kmPerLiter: number, unit: FuelUnit): string {
  if (unit === "km_gal") {
    const kmPerGal = Math.round(kmPerLiter * LITERS_PER_US_GALLON);
    return `${kmPerGal} km/gal`;
  }
  return `${kmPerLiter.toFixed(1)} km/L`;
}
