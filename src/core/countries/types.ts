import type { CountryCode, CurrencyCode } from "../schemas/motorcycle";

export type FuelUnit = "km_gal" | "km_l";

export interface CostBreakdownItem {
  key: string;
  label: string;
  amount: number;
  note: string;
  isExempt?: boolean;
}

export interface OnRoadCostBreakdown {
  country: CountryCode;
  currency: CurrencyCode;
  basePriceLocal: number;
  items: CostBreakdownItem[];
  totalExtras: number;
  totalOnRoad: number;
  annualTaxExempt: boolean;
  estimatedMonthlyFuelCost: number;
}

export interface CountryProfile {
  code: CountryCode;
  name: string;
  flag: string;
  defaultCurrency: CurrencyCode;
  acceptedListingCurrencies: CurrencyCode[];
  defaultLocale: "es" | "en";
  numberLocale: string;
  fuelUnit: FuelUnit;
  /** Precio promedio referencia de gasolina por litro en moneda local */
  avgFuelPricePerLiter: number;
  /** Presupuestos de ejemplo para filtros rápidos en moneda local */
  quickBudgetThresholds: {
    economicMax: number;
    midMax: number;
  };
  calculateOnRoadCosts: (params: {
    basePriceLocal: number;
    displacementCc: number;
    fuelEfficiencyKmL: number;
    monthlyKm: number;
  }) => OnRoadCostBreakdown;
}
