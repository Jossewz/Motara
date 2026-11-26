import type { CountryProfile } from "./types";

const AVG_FUEL_PRICE_CLP_PER_LITER = 1320;

export const chileProfile: CountryProfile = {
  code: "CL",
  name: "Chile",
  flag: "🇨🇱",
  defaultCurrency: "CLP",
  acceptedListingCurrencies: ["CLP", "USD"],
  defaultLocale: "es",
  numberLocale: "es-CL",
  fuelUnit: "km_l",
  avgFuelPricePerLiter: AVG_FUEL_PRICE_CLP_PER_LITER,
  quickBudgetThresholds: {
    economicMax: 2_300_000,
    midMax: 4_500_000,
  },
  calculateOnRoadCosts: ({ basePriceLocal, displacementCc, fuelEfficiencyKmL, monthlyKm }) => {
    const soap = 38_000;
    const inscripcionPatente = 85_000;
    const permisoCirculacion = Math.max(34_000, Math.round(basePriceLocal * (displacementCc <= 150 ? 0.01 : 0.014)));

    const items = [
      {
        key: "soap",
        label: "SOAP Obligatorio",
        amount: soap,
        note: "Seguro Obligatorio de Accidentes Personales (anual)",
      },
      {
        key: "registration",
        label: "Primera Inscripción y Patente",
        amount: inscripcionPatente,
        note: "Registro Civil + placa patente única",
      },
      {
        key: "circulation_permit",
        label: "Permiso de Circulación",
        amount: permisoCirculacion,
        note: "Estimado municipal según tasación fiscal",
      },
    ];

    const totalExtras = items.reduce((sum, item) => sum + item.amount, 0);
    const estimatedMonthlyFuelCost = Math.round(
      (monthlyKm / Math.max(fuelEfficiencyKmL, 1)) * AVG_FUEL_PRICE_CLP_PER_LITER
    );

    return {
      country: "CL",
      currency: "CLP",
      basePriceLocal,
      items,
      totalExtras,
      totalOnRoad: basePriceLocal + totalExtras,
      annualTaxExempt: false,
      estimatedMonthlyFuelCost,
    };
  },
};
