import type { CountryProfile } from "./types";

const LITERS_PER_US_GALLON = 3.78541;
const AVG_FUEL_PRICE_PEN_PER_GALLON = 16.5;

export const peruProfile: CountryProfile = {
  code: "PE",
  name: "Perú",
  flag: "🇵🇪",
  defaultCurrency: "PEN",
  acceptedListingCurrencies: ["PEN", "USD"],
  defaultLocale: "es",
  numberLocale: "es-PE",
  fuelUnit: "km_gal",
  avgFuelPricePerLiter: Number((AVG_FUEL_PRICE_PEN_PER_GALLON / LITERS_PER_US_GALLON).toFixed(2)),
  quickBudgetThresholds: {
    economicMax: 7_500,
    midMax: 15_000,
  },
  calculateOnRoadCosts: ({ basePriceLocal, displacementCc, fuelEfficiencyKmL, monthlyKm }) => {
    const soat = displacementCc <= 150 ? 280 : displacementCc <= 250 ? 390 : 540;
    const sunarpPlaca = 260;

    const items = [
      {
        key: "soat",
        label: "SOAT Obligatorio (Estimado)",
        amount: soat,
        note: "Moto de uso particular (varía por región y aseguradora)",
      },
      {
        key: "registration",
        label: "Tarjeta de Propiedad y Placa",
        amount: sunarpPlaca,
        note: "Trámite registral SUNARP + placa AAP",
      },
    ];

    const totalExtras = items.reduce((sum, item) => sum + item.amount, 0);
    const litersMonth = monthlyKm / Math.max(fuelEfficiencyKmL, 1);
    const estimatedMonthlyFuelCost = Math.round(
      (litersMonth / LITERS_PER_US_GALLON) * AVG_FUEL_PRICE_PEN_PER_GALLON
    );

    return {
      country: "PE",
      currency: "PEN",
      basePriceLocal,
      items,
      totalExtras,
      totalOnRoad: basePriceLocal + totalExtras,
      annualTaxExempt: true,
      estimatedMonthlyFuelCost,
    };
  },
};
