import { describe, it, expect } from "vitest";
import {
  convertCurrency,
  FALLBACK_USD_RATES,
  formatFuelEfficiency,
  formatMoney,
} from "./converter";

describe("currency & unit converter", () => {
  it("devuelve el mismo monto cuando la moneda origen y destino son iguales", () => {
    expect(convertCurrency(123456, "COP", "COP")).toBe(123456);
    expect(convertCurrency(500, "USD", "USD")).toBe(500);
  });

  it("convierte correctamente usando FALLBACK_USD_RATES y mantiene precisión en ida y vuelta", () => {
    expect(convertCurrency(100, "USD", "COP", FALLBACK_USD_RATES)).toBe(425_000);

    const originalCop = 8_000_000;
    const inMxn = convertCurrency(originalCop, "COP", "MXN", FALLBACK_USD_RATES);
    const backToCop = convertCurrency(inMxn, "MXN", "COP", FALLBACK_USD_RATES);
    const relativeDiff = Math.abs(backToCop - originalCop) / originalCop;

    expect(relativeDiff).toBeLessThanOrEqual(0.01);
  });

  it("formatea eficiencia de combustible según la unidad del país", () => {
    expect(formatFuelEfficiency(40, "km_gal")).toBe("151 km/gal");
    expect(formatFuelEfficiency(40, "km_l")).toBe("40.0 km/L");
  });

  it("formatea moneda COP en locale es-CO", () => {
    expect(formatMoney(1_500_000, "COP", "es-CO")).toContain("1.500.000");
  });
});
