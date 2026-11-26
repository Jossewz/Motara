import type { ErgonomicsEvaluation } from "../ergonomics/calculator";
import type { BikeCategory, RidingUse } from "../schemas/motorcycle";

export interface RecommendationScore {
  totalPercent: number;
  ergonomicsComponent: number;
  useCaseComponent: number;
  budgetComponent: number;
  highlightKeys: string[];
}

const USE_CATEGORY_AFFINITY: Record<RidingUse, Partial<Record<BikeCategory, number>>> = {
  city: {
    street: 1,
    scooter: 1,
    sport_naked: 0.9,
    classic_retro: 0.9,
    enduro_dual: 0.7,
    cruiser: 0.75,
    touring: 0.55,
  },
  work: {
    street: 1,
    classic_retro: 0.9,
    scooter: 0.85,
    enduro_dual: 0.75,
    sport_naked: 0.7,
    cruiser: 0.5,
    touring: 0.4,
  },
  highway: {
    touring: 1,
    sport_naked: 0.95,
    cruiser: 0.9,
    enduro_dual: 0.8,
    classic_retro: 0.65,
    scooter: 0.55,
    street: 0.45,
  },
  adventure: {
    enduro_dual: 1,
    touring: 0.85,
    street: 0.55,
    classic_retro: 0.5,
    sport_naked: 0.45,
    scooter: 0.25,
    cruiser: 0.3,
  },
  first_bike: {
    street: 1,
    classic_retro: 0.95,
    scooter: 0.95,
    sport_naked: 0.85,
    cruiser: 0.8,
    enduro_dual: 0.65,
    touring: 0.45,
  },
};

/**
 * Calcula el Match % personalizado (0-100) combinando ergonomía (40%), necesidad (35%) y presupuesto (25%).
 */
export function calculateRecommendationScore(params: {
  ergonomics: ErgonomicsEvaluation;
  ridingUse: RidingUse;
  category: BikeCategory;
  displacementCc: number;
  powerHp: number | null;
  weightKg: number | null;
  hasAbs: boolean;
  hasCbs: boolean;
  fuelEfficiencyKmL: number | null;
  totalOnRoadLocal: number | null;
  maxBudgetLocal?: number;
}): RecommendationScore {
  const highlightKeys: string[] = [];

  // 1. Ergonomía (40 pts)
  const ergonomicsComponent = Math.round((params.ergonomics.score / 10) * 40);
  if (params.ergonomics.tier === "flat_foot") highlightKeys.push("ergo_flat_foot");
  else if (params.ergonomics.tier === "ball_of_foot") highlightKeys.push("ergo_comfortable");

  // 2. Necesidad / Uso (35 pts)
  const affinity = USE_CATEGORY_AFFINITY[params.ridingUse]?.[params.category] ?? 0.65;
  let useRaw = affinity * 22;

  if (params.hasAbs) {
    useRaw += 6;
    highlightKeys.push("safety_abs");
  } else if (params.hasCbs) {
    useRaw += 3;
  }

  if ((params.ridingUse === "city" || params.ridingUse === "work") && (params.fuelEfficiencyKmL ?? 0) >= 35) {
    useRaw += 7;
    highlightKeys.push("fuel_saver");
  } else if (params.ridingUse === "highway" && (params.powerHp ?? 0) >= 14) {
    useRaw += 7;
    highlightKeys.push("highway_power");
  } else if (params.ridingUse === "first_bike" && (params.weightKg ?? 200) <= 135) {
    useRaw += 7;
    highlightKeys.push("lightweight_beginner");
  } else if (params.ridingUse === "adventure" && params.category === "enduro_dual") {
    useRaw += 7;
  }

  const useCaseComponent = Math.min(35, Math.round(useRaw));

  // 3. Presupuesto (25 pts)
  let budgetComponent = 20;
  if (params.maxBudgetLocal && params.totalOnRoadLocal) {
    if (params.totalOnRoadLocal <= params.maxBudgetLocal) {
      budgetComponent = 25;
      highlightKeys.push("within_budget");
    } else {
      const overRatio = (params.totalOnRoadLocal - params.maxBudgetLocal) / params.maxBudgetLocal;
      budgetComponent = Math.max(0, Math.round(25 - overRatio * 50));
    }
  }

  const totalPercent = Math.min(100, Math.max(10, ergonomicsComponent + useCaseComponent + budgetComponent));

  return {
    totalPercent,
    ergonomicsComponent,
    useCaseComponent,
    budgetComponent,
    highlightKeys,
  };
}
