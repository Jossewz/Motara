import type { CountryProfile } from "./types";

const LITERS_PER_US_GALLON = 3.78541;
const AVG_FUEL_PRICE_COP_PER_GALLON = 15800;

export const colombiaProfile: CountryProfile = {
  code: "CO",
  name: "Colombia",
  flag: "🇨🇴",
  defaultCurrency: "COP",
  acceptedListingCurrencies: ["COP", "USD"],
  defaultLocale: "es",
  numberLocale: "es-CO",
  fuelUnit: "km_gal",
  avgFuelPricePerLiter: Math.round(AVG_FUEL_PRICE_COP_PER_GALLON / LITERS_PER_US_GALLON),
  quickBudgetThresholds: {
    economicMax: 8_500_000,
    midMax: 15_000_000,
  },
  calculateOnRoadCosts: ({ basePriceLocal, displacementCc, fuelEfficiencyKmL, monthlyKm }) => {
    // Tarifas SOAT de referencia Colombia (Ley 2283)
    let soat = 308_500;
    let soatNote = "100cc a 200cc (50% Desc. Ley 2283)";
    if (displacementCc < 100) {
      soat = 230_200;
      soatNote = "Ciclomotor / <100cc (50% Desc.)";
    } else if (displacementCc > 200) {
      soat = 830_100;
      soatNote = ">200cc (Tarifa plena)";
    }

    const matriculaPlaca = 320_000;
    const semaforizacion = 78_000;

    const annualTaxExempt = displacementCc <= 125;
    const impuestoVehicular = annualTaxExempt ? 0 : Math.round(basePriceLocal * 0.015 * 0.65);

    const items = [
      { key: "soat", label: "SOAT Obligatorio", amount: soat, note: soatNote },
      {
        key: "registration",
        label: "Matrícula + Placa + RUNT",
        amount: matriculaPlaca,
        note: "Inscripción inicial estimada",
      },
      {
        key: "vehicle_tax",
        label: "Impuesto Vehicular",
        amount: impuestoVehicular,
        note: annualTaxExempt
          ? "Exenta de impuesto anual (≤ 125 cc)"
          : "Impuesto departamental (~1.5% prorrateado)",
        isExempt: annualTaxExempt,
      },
      {
        key: "transit_fees",
        label: "Derechos de Tránsito",
        amount: semaforizacion,
        note: "Semaforización y sistematización",
      },
    ];

    const totalExtras = items.reduce((sum, item) => sum + item.amount, 0);
    const litersMonth = monthlyKm / Math.max(fuelEfficiencyKmL, 1);
    const estimatedMonthlyFuelCost = Math.round(
      (litersMonth / LITERS_PER_US_GALLON) * AVG_FUEL_PRICE_COP_PER_GALLON
    );

    return {
      country: "CO",
      currency: "COP",
      basePriceLocal,
      items,
      totalExtras,
      totalOnRoad: basePriceLocal + totalExtras,
      annualTaxExempt,
      estimatedMonthlyFuelCost,
    };
  },
};
