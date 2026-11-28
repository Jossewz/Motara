import { describe, it, expect } from "vitest";
import { getCountryProfile, SUPPORTED_COUNTRIES } from "./registry";

describe("country profiles", () => {
  it("calcula costos reales de Colombia para 125 cc coincidiendo con legacy GN 125", () => {
    const co = getCountryProfile("CO");
    const res = co.calculateOnRoadCosts({
      basePriceLocal: 7_419_000,
      displacementCc: 125,
      fuelEfficiencyKmL: 36.98,
      monthlyKm: 900,
    });

    expect(res.totalExtras).toBe(706_500);
    expect(res.totalOnRoad).toBe(8_125_500);
    expect(res.annualTaxExempt).toBe(true);
  });

  it("aplica los tramos oficiales de SOAT en Colombia según cilindraje", () => {
    const co = getCountryProfile("CO");
    const getSoat = (cc: number) =>
      co
        .calculateOnRoadCosts({
          basePriceLocal: 6_000_000,
          displacementCc: cc,
          fuelEfficiencyKmL: 40,
          monthlyKm: 900,
        })
        .items.find((i) => i.key === "soat")?.amount;

    expect(getSoat(99)).toBe(230_200);
    expect(getSoat(150)).toBe(308_500);
    expect(getSoat(201)).toBe(830_100);
  });

  it("calcula impuesto vehicular en Colombia para > 125 cc dentro del rango esperado", () => {
    const co = getCountryProfile("CO");
    const res = co.calculateOnRoadCosts({
      basePriceLocal: 10_630_000,
      displacementCc: 162,
      fuelEfficiencyKmL: 35.66,
      monthlyKm: 900,
    });

    const tax = res.items.find((i) => i.key === "vehicle_tax")?.amount ?? 0;
    expect(tax).toBeGreaterThanOrEqual(103_642);
    expect(tax).toBeLessThanOrEqual(103_643);
    expect(res.annualTaxExempt).toBe(false);
  });

  it("mantiene consistencia matemática, moneda y gasto de combustible positivo en todos los países", () => {
    const expectedCurrencies = {
      CO: "COP",
      MX: "MXN",
      PE: "PEN",
      CL: "CLP",
    } as const;

    for (const profile of SUPPORTED_COUNTRIES) {
      const res = profile.calculateOnRoadCosts({
        basePriceLocal: 5_000_000,
        displacementCc: 150,
        fuelEfficiencyKmL: 35,
        monthlyKm: 900,
      });

      const itemsSum = res.items.reduce((acc, item) => acc + item.amount, 0);
      expect(res.currency).toBe(expectedCurrencies[profile.code]);
      expect(res.totalExtras).toBe(itemsSum);
      expect(res.totalOnRoad).toBe(res.basePriceLocal + res.totalExtras);
      expect(res.estimatedMonthlyFuelCost).toBeGreaterThan(0);
    }
  });
});
