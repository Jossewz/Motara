import { describe, it, expect } from "vitest";
import { estimateInseamMm, evaluateErgonomics } from "./calculator";

describe("estimateInseamMm", () => {
  it("estima 728 mm para 160 cm por defecto", () => {
    expect(estimateInseamMm(160)).toBe(728);
  });

  it("respeta una entrepierna personalizada válida y descarta valores fuera de rango", () => {
    expect(estimateInseamMm(160, 760)).toBe(760);
    expect(estimateInseamMm(160, 400)).toBe(728);
  });
});

describe("evaluateErgonomics", () => {
  it("devuelve tier unknown y score 5 cuando no hay altura de asiento", () => {
    const res = evaluateErgonomics({
      heightCm: 170,
      seatHeightMm: null,
      weightKg: 130,
      category: "street",
      experienceLevel: "beginner",
    });

    expect(res.tier).toBe("unknown");
    expect(res.score).toBe(5);
  });

  it("evalúa flat_foot (10) para 160 cm en classic_retro de 735 mm", () => {
    const res = evaluateErgonomics({
      heightCm: 160,
      seatHeightMm: 735,
      weightKg: 119,
      category: "classic_retro",
      experienceLevel: "beginner",
    });

    expect(res.tier).toBe("flat_foot");
    expect(res.score).toBe(10);
    expect(res.effectiveReachDeltaMm).toBe(7);
  });

  it("evalúa ball_of_foot (8.6) para 160 cm en sport_naked de 780 mm", () => {
    const res = evaluateErgonomics({
      heightCm: 160,
      seatHeightMm: 780,
      weightKg: 123,
      category: "sport_naked",
      experienceLevel: "beginner",
    });

    expect(res.tier).toBe("ball_of_foot");
    expect(res.score).toBe(8.6);
    expect(res.effectiveReachDeltaMm).toBe(62);
  });

  it("respeta los umbrales exactos de los tiers con classic_retro e inseam 728 mm", () => {
    const base = {
      heightCm: 160,
      weightKg: 120,
      category: "classic_retro" as const,
      experienceLevel: "intermediate" as const,
    };

    expect(evaluateErgonomics({ ...base, seatHeightMm: 773 }).tier).toBe("flat_foot");
    expect(evaluateErgonomics({ ...base, seatHeightMm: 774 }).tier).toBe("ball_of_foot");
    expect(evaluateErgonomics({ ...base, seatHeightMm: 798 }).tier).toBe("ball_of_foot");
    expect(evaluateErgonomics({ ...base, seatHeightMm: 799 }).tier).toBe("tiptoe");
    expect(evaluateErgonomics({ ...base, seatHeightMm: 823 }).tier).toBe("tiptoe");
    expect(evaluateErgonomics({ ...base, seatHeightMm: 824 }).tier).toBe("challenging");
  });

  it("aplica penalización de 0.6 solo a principiantes con motos mayores a 155 kg", () => {
    const heavyBeginner = evaluateErgonomics({
      heightCm: 160,
      seatHeightMm: 735,
      weightKg: 160,
      category: "classic_retro",
      experienceLevel: "beginner",
    });
    const heavyAdvanced = evaluateErgonomics({
      heightCm: 160,
      seatHeightMm: 735,
      weightKg: 160,
      category: "classic_retro",
      experienceLevel: "advanced",
    });
    const lightBeginner = evaluateErgonomics({
      heightCm: 160,
      seatHeightMm: 735,
      weightKg: 150,
      category: "classic_retro",
      experienceLevel: "beginner",
    });

    expect(heavyBeginner.weightPenaltyApplied).toBe(true);
    expect(heavyBeginner.score).toBe(9.4);
    expect(heavyAdvanced.weightPenaltyApplied).toBe(false);
    expect(heavyAdvanced.score).toBe(10);
    expect(lightBeginner.weightPenaltyApplied).toBe(false);
    expect(lightBeginner.score).toBe(10);
  });
});
