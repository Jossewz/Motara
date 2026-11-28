import type { BadgeColor } from "@/core/ergonomics/calculator";

export const ERGO_BADGE_STYLE: Record<
  BadgeColor,
  { color: string; bg: string; border: string }
> = {
  emerald: {
    color: "var(--emerald)",
    bg: "var(--emerald-bg)",
    border: "var(--emerald-border)",
  },
  teal: {
    color: "var(--teal)",
    bg: "var(--teal-bg)",
    border: "var(--teal-border)",
  },
  amber: {
    color: "var(--amber)",
    bg: "var(--amber-bg)",
    border: "var(--amber-border)",
  },
  rose: {
    color: "var(--rose)",
    bg: "var(--rose-bg)",
    border: "var(--rose-border)",
  },
};
