import { describe, it, expect } from "vitest";
import type { ErgonomicsEvaluation } from "../ergonomics/calculator";
import { calculateRecommendationScore } from "./scorer";

const idealErgo: ErgonomicsEvaluation = {
  score: 10,
  tier: "flat_foot",
  badgeColor: "emerald",
  estimatedInseamMm: 750,
  effectiveReachDeltaMm: 0,
  weightPenaltyApplied: false,
};

const poorErgo: ErgonomicsEvaluation = {
  score: 1,
  tier: "challenging",
  badgeColor: "rose",
  estimatedInseamMm: 650,
  effectiveReachDeltaMm: 140,
  weightPenaltyApplied: true,
};

describe("calculateRecommendationScore", () => {
  it("mantiene el puntaje total acotado entre 10 y 100", () => {
    const low = calculateRecommendationScore({
      ergonomics: poorErgo,
      ridingUse: "adventure",
      category: "scooter",
      displacementCc: 110,
      powerHp: 7,
      weightKg: 170,
      hasAbs: false,
      hasCbs: false,
      fuelEfficiencyKmL: 25,
      totalOnRoadLocal: 20_000_000,
      maxBudgetLocal: 5_000_000,
    });

    const high = calculateRecommendationScore({
      ergonomics: idealErgo,
      ridingUse: "city",
      category: "street",
      displacementCc: 125,
      powerHp: 11,
      weightKg: 115,
      hasAbs: true,
      hasCbs: false,
      fuelEfficiencyKmL: 42,
      totalOnRoadLocal: 7_000_000,
      maxBudgetLocal: 10_000_000,
    });

    expect(low.totalPercent).toBeGreaterThanOrEqual(10);
    expect(high.totalPercent).toBeLessThanOrEqual(100);
  });

  it("calcula correctamente el componente de presupuesto y la etiqueta within_budget", () => {
    const within = calculateRecommendationScore({
      ergonomics: idealErgo,
      ridingUse: "city",
      category: "street",
      displacementCc: 125,
      powerHp: 10,
      weightKg: 115,
      hasAbs: false,
      hasCbs: false,
      fuelEfficiencyKmL: 34,
      totalOnRoadLocal: 8_000_000,
      maxBudgetLocal: 8_500_000,
    });

    const over50 = calculateRecommendationScore({
      ergonomics: idealErgo,
      ridingUse: "city",
      category: "street",
      displacementCc: 125,
      powerHp: 10,
      weightKg: 115,
      hasAbs: false,
      hasCbs: false,
      fuelEfficiencyKmL: 34,
      totalOnRoadLocal: 15_000_000,
      maxBudgetLocal: 10_000_000,
    });

    const noBudget = calculateRecommendationScore({
      ergonomics: idealErgo,
      ridingUse: "city",
      category: "street",
      displacementCc: 125,
      powerHp: 10,
      weightKg: 115,
      hasAbs: false,
      hasCbs: false,
      fuelEfficiencyKmL: 34,
      totalOnRoadLocal: 8_000_000,
    });

    expect(within.budgetComponent).toBe(25);
    expect(within.highlightKeys).toContain("within_budget");
    expect(over50.budgetComponent).toBe(0);
    expect(noBudget.budgetComponent).toBe(20);
  });

  it("agrega highlights de seguridad y ahorro, y pondera la ergonomía sobre 40 puntos", () => {
    const ergo: ErgonomicsEvaluation = {
      ...idealErgo,
      score: 8.6,
      tier: "ball_of_foot",
      badgeColor: "teal",
    };

    const res = calculateRecommendationScore({
      ergonomics: ergo,
      ridingUse: "city",
      category: "street",
      displacementCc: 125,
      powerHp: 10.5,
      weightKg: 119,
      hasAbs: true,
      hasCbs: false,
      fuelEfficiencyKmL: 36,
      totalOnRoadLocal: 8_125_500,
      maxBudgetLocal: 9_000_000,
    });

    expect(res.highlightKeys).toContain("safety_abs");
    expect(res.highlightKeys).toContain("fuel_saver");
    expect(res.ergonomicsComponent).toBe(Math.round((ergo.score / 10) * 40));
  });
});
