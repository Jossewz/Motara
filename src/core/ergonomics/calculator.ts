import type { BikeCategory, ExperienceLevel } from "../schemas/motorcycle";

export type ErgonomicsTier = "flat_foot" | "ball_of_foot" | "tiptoe" | "challenging" | "unknown";
export type BadgeColor = "emerald" | "teal" | "amber" | "rose";

export interface ErgonomicsEvaluation {
  score: number;
  tier: ErgonomicsTier;
  badgeColor: BadgeColor;
  estimatedInseamMm: number;
  effectiveReachDeltaMm: number;
  weightPenaltyApplied: boolean;
}

const CATEGORY_WIDTH_OFFSET_MM: Record<BikeCategory, number> = {
  classic_retro: 0,
  street: 5,
  sport_naked: 10,
  cruiser: -5,
  enduro_dual: 12,
  scooter: 24,
  touring: 22,
};

/**
 * Estima la entrepierna en mm a partir de la estatura o usa el valor exacto si fue provisto.
 */
export function estimateInseamMm(heightCm: number, customInseamMm?: number): number {
  if (customInseamMm && customInseamMm >= 550 && customInseamMm <= 1050) {
    return Math.round(customInseamMm);
  }
  return Math.round(heightCm * 4.55);
}

/**
 * Evalúa la ergonomía dinámica para cualquier estatura, considerando ancho estimado del sillín y peso.
 */
export function evaluateErgonomics(params: {
  heightCm: number;
  inseamMm?: number;
  seatHeightMm: number | null;
  weightKg: number | null;
  category: BikeCategory;
  experienceLevel: ExperienceLevel;
}): ErgonomicsEvaluation {
  const estimatedInseamMm = estimateInseamMm(params.heightCm, params.inseamMm);

  if (!params.seatHeightMm) {
    return {
      score: 5,
      tier: "unknown",
      badgeColor: "amber",
      estimatedInseamMm,
      effectiveReachDeltaMm: 0,
      weightPenaltyApplied: false,
    };
  }

  const widthOffset = CATEGORY_WIDTH_OFFSET_MM[params.category] ?? 8;
  const effectiveReachDeltaMm = params.seatHeightMm + widthOffset - estimatedInseamMm;

  // Penalización sutil si la moto es pesada para un piloto principiante
  const weightPenaltyApplied =
    params.experienceLevel === "beginner" && (params.weightKg ?? 0) > 155;
  const weightPenalty = weightPenaltyApplied ? 0.6 : 0;

  if (effectiveReachDeltaMm <= 45) {
    return {
      score: Math.max(1, Number((10 - weightPenalty).toFixed(1))),
      tier: "flat_foot",
      badgeColor: "emerald",
      estimatedInseamMm,
      effectiveReachDeltaMm,
      weightPenaltyApplied,
    };
  }

  if (effectiveReachDeltaMm <= 70) {
    return {
      score: Math.max(1, Number((8.6 - weightPenalty).toFixed(1))),
      tier: "ball_of_foot",
      badgeColor: "teal",
      estimatedInseamMm,
      effectiveReachDeltaMm,
      weightPenaltyApplied,
    };
  }

  if (effectiveReachDeltaMm <= 95) {
    return {
      score: Math.max(1, Number((7.0 - weightPenalty).toFixed(1))),
      tier: "tiptoe",
      badgeColor: "amber",
      estimatedInseamMm,
      effectiveReachDeltaMm,
      weightPenaltyApplied,
    };
  }

  return {
    score: Math.max(1, Number((4.5 - weightPenalty).toFixed(1))),
    tier: "challenging",
    badgeColor: "rose",
    estimatedInseamMm,
    effectiveReachDeltaMm,
    weightPenaltyApplied,
  };
}
