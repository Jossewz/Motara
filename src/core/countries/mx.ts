import type { CountryProfile } from "./types";

const AVG_FUEL_PRICE_MXN_PER_LITER = 24.5;

export const mexicoProfile: CountryProfile = {
  code: "MX",
  name: "México",
  flag: "🇲🇽",
  defaultCurrency: "MXN",
  acceptedListingCurrencies: ["MXN", "USD"],
  defaultLocale: "es",
  numberLocale: "es-MX",
  fuelUnit: "km_l",
  avgFuelPricePerLiter: AVG_FUEL_PRICE_MXN_PER_LITER,
  quickBudgetThresholds: {
    economicMax: 45_000,
    midMax: 95_000,
  },
  calculateOnRoadCosts: ({ basePriceLocal, displacementCc, fuelEfficiencyKmL, monthlyKm }) => {
    const placasTarjeta = 1_100;
    const refrendo = displacementCc <= 250 ? 680 : 1_350;
    // Seguro de Responsabilidad Civil estimado anual
    const seguroRc = displacementCc <= 200 ? 2_400 : 4_200;

    const items = [
      {
        key: "plates",
        label: "Placas y Tarjeta de Circulación",
        amount: placasTarjeta,
        note: "Promedio referencial estatal de alta vehicular",
      },
      {
        key: "refrendo",
        label: "Refrendo / Derechos Anuales",
        amount: refrendo,
        note: "Estimado anual según cilindrada (varía por estado)",
      },
      {
        key: "insurance",
        label: "Seguro RC Estimado",
        amount: seguroRc,
        note: "Cobertura básica de responsabilidad civil anual",
      },
    ];

    const totalExtras = items.reduce((sum, item) => sum + item.amount, 0);
    const estimatedMonthlyFuelCost = Math.round(
      (monthlyKm / Math.max(fuelEfficiencyKmL, 1)) * AVG_FUEL_PRICE_MXN_PER_LITER
    );

    return {
      country: "MX",
      currency: "MXN",
      basePriceLocal,
      items,
      totalExtras,
      totalOnRoad: basePriceLocal + totalExtras,
      annualTaxExempt: false,
      estimatedMonthlyFuelCost,
    };
  },
};
