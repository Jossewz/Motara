"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Check, ExternalLink, Fuel, Receipt, Ruler, Sparkles, X } from "lucide-react";
import type { EnrichedMotorcycle } from "@/core/catalog/types";
import type { CountryProfile } from "@/core/countries/types";
import { formatFuelEfficiency, formatMoney } from "@/core/currency/converter";
import { BikeImage } from "../ui/BikeImage";
import { ERGO_BADGE_STYLE } from "../ui/badgeStyles";

interface DetailModalProps {
  moto: EnrichedMotorcycle | null;
  countryProfile: CountryProfile;
  monthlyKm: number;
  isCompared: boolean;
  compareFull: boolean;
  onClose: () => void;
  onToggleCompare: (moto: EnrichedMotorcycle) => void;
}

export function DetailModal({
  moto,
  countryProfile,
  monthlyKm,
  isCompared,
  compareFull,
  onClose,
  onToggleCompare,
}: DetailModalProps) {
  const t = useTranslations();

  useEffect(() => {
    if (!moto) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [moto, onClose]);

  if (!moto) return null;

  const ergoStyle = ERGO_BADGE_STYLE[moto.ergonomics.badgeColor];
  const efficiency = moto.fuelEfficiencyKmL ?? 32;
  const rangeKm = moto.tankCapacityLiters
    ? Math.round(moto.tankCapacityLiters * efficiency)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("detail.close")}
          className="sticky float-right top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-40 w-full shrink-0 items-center justify-center rounded-2xl border border-[var(--border-light)] bg-[var(--bg-media)] p-4 sm:w-56">
            <BikeImage
              src={moto.imageUrl}
              alt={`${moto.brand} ${moto.model}`}
              className="max-h-32 w-full object-contain"
            />
          </div>

          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                {moto.brand}
              </span>
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {moto.categoryLabel}
              </span>
              <span className="rounded-full bg-[var(--accent-orange-light)] px-2.5 py-0.5 text-[11px] font-black text-[var(--accent-orange)]">
                {t("catalog.matchLabel")} {moto.recommendation.totalPercent}%
              </span>
            </div>

            <h2 className="text-xl font-black tracking-tight text-[var(--text-main)] sm:text-2xl">
              {moto.model}
            </h2>

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3">
              <div>
                <span className="block text-[10.5px] font-semibold text-[var(--text-muted)]">
                  {t("catalog.basePriceLabel")}
                </span>
                <strong className="text-xs font-extrabold text-[var(--text-main)] sm:text-sm">
                  {formatMoney(
                    moto.costs.basePriceLocal,
                    moto.costs.currency,
                    countryProfile.numberLocale
                  )}
                </strong>
              </div>
              <div>
                <span className="block text-[10.5px] font-semibold text-[var(--text-muted)]">
                  {t("catalog.extrasLabel")}
                </span>
                <strong className="text-xs font-extrabold text-[var(--emerald)] sm:text-sm">
                  +{" "}
                  {formatMoney(
                    moto.costs.totalExtras,
                    moto.costs.currency,
                    countryProfile.numberLocale
                  )}
                </strong>
              </div>
              <div>
                <span className="block text-[10.5px] font-extrabold text-[var(--accent-orange)]">
                  {t("catalog.onRoadLabel")}
                </span>
                <strong className="text-sm font-black text-[var(--accent-orange)] sm:text-base">
                  {formatMoney(
                    moto.costs.totalOnRoad,
                    moto.costs.currency,
                    countryProfile.numberLocale
                  )}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Why it fits you */}
        <div className="mt-5 rounded-2xl border border-[var(--accent-orange-border)] bg-[var(--accent-orange-light)]/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-black text-[var(--text-main)]">
              <Sparkles className="h-4 w-4 text-[var(--accent-orange)]" />
              {t("detail.whyTitle", { percent: moto.recommendation.totalPercent })}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {moto.recommendation.highlightKeys.map((key) => (
                <span
                  key={key}
                  className="rounded-full border border-[var(--accent-orange-border)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[var(--accent-orange)]"
                >
                  {t(`catalog.highlights.${key}`)}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3 text-xs">
            <div className="rounded-xl bg-[var(--bg-card)] p-2.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                {t("detail.scoreErgo")}
              </span>
              <div className="font-black text-[var(--text-main)]">
                {moto.recommendation.ergonomicsComponent} / 40 pts
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-card)] p-2.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                {t("detail.scoreUse")}
              </span>
              <div className="font-black text-[var(--text-main)]">
                {moto.recommendation.useCaseComponent} / 35 pts
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-card)] p-2.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                {t("detail.scoreBudget")}
              </span>
              <div className="font-black text-[var(--text-main)]">
                {moto.recommendation.budgetComponent} / 25 pts
              </div>
            </div>
          </div>
        </div>

        {/* Country cost breakdown */}
        <div className="mt-4 rounded-2xl border border-[var(--border-light)] bg-[var(--bg-card-elevated)] p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-black text-[var(--text-main)]">
            <Receipt className="h-4 w-4 text-[var(--emerald)]" />
            {t("detail.papersTitle", { country: t(`countries.${countryProfile.code}`) })}
          </h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {moto.costs.items.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3"
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--text-secondary)]">
                    {item.label}
                  </span>
                  <strong className="font-black text-[var(--emerald)]">
                    {formatMoney(
                      item.amount,
                      moto.costs.currency,
                      countryProfile.numberLocale
                    )}
                  </strong>
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Ergonomics check */}
        <div className="mt-4 rounded-2xl border border-[var(--border-light)] bg-[var(--bg-card-elevated)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-black text-[var(--text-main)]">
              <Ruler className="h-4 w-4 text-[var(--accent-orange)]" />
              {t("detail.ergoTitle")}
            </h3>
            <span
              className="rounded-full border px-2.5 py-0.5 text-xs font-extrabold"
              style={{
                color: ergoStyle.color,
                backgroundColor: ergoStyle.bg,
                borderColor: ergoStyle.border,
              }}
            >
              {t(`catalog.tiers.${moto.ergonomics.tier}.verdict`)} ·{" "}
              {moto.ergonomics.score}/10
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <span className="block text-[10.5px] font-semibold text-[var(--text-muted)]">
                {t("detail.seatHeight")}
              </span>
              <strong className="text-sm font-black text-[var(--text-main)]">
                {moto.seatHeightMm ? `${moto.seatHeightMm} mm` : t("catalog.seatUnknown")}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <span className="block text-[10.5px] font-semibold text-[var(--text-muted)]">
                {t("detail.yourInseam")}
              </span>
              <strong className="text-sm font-black text-[var(--accent-orange)]">
                {moto.ergonomics.estimatedInseamMm} mm
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <span className="block text-[10.5px] font-semibold text-[var(--text-muted)]">
                {t("detail.weight")}
              </span>
              <strong className="text-sm font-black text-[var(--text-main)]">
                {moto.weightKg ? `${moto.weightKg} kg` : "—"}
              </strong>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[var(--text-main)]">
            {t(`catalog.tiers.${moto.ergonomics.tier}.posture`)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {t(`catalog.tiers.${moto.ergonomics.tier}.tip`)}
          </p>
        </div>

        {/* Pros & Cons */}
        {(moto.pros.length > 0 || moto.cons.length > 0) && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--emerald-border)] bg-[var(--emerald-bg)] p-4">
              <h4 className="text-xs font-black uppercase tracking-wide text-[var(--emerald)]">
                {t("detail.prosTitle")}
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-main)]">
                {moto.pros.map((pro, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--rose-border)] bg-[var(--rose-bg)] p-4">
              <h4 className="text-xs font-black uppercase tracking-wide text-[var(--rose)]">
                {t("detail.consTitle")}
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-main)]">
                {moto.cons.map((con, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--rose)]" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Fuel */}
        <div className="mt-4 rounded-2xl border border-[var(--border-light)] bg-[var(--bg-card-elevated)] p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-black text-[var(--text-main)]">
            <Fuel className="h-4 w-4 text-[var(--amber)]" />
            {t("detail.fuelTitle")}
          </h3>
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <span className="block text-[10.5px] text-[var(--text-muted)]">
                {t("catalog.consumptionLabel")}
              </span>
              <strong className="font-black text-[var(--text-main)]">
                {formatFuelEfficiency(efficiency, countryProfile.fuelUnit)}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <span className="block text-[10.5px] text-[var(--text-muted)]">
                {t("catalog.monthlyFuelLabel", { km: monthlyKm })}
              </span>
              <strong className="font-black text-[var(--accent-orange)]">
                {formatMoney(
                  moto.costs.estimatedMonthlyFuelCost,
                  moto.costs.currency,
                  countryProfile.numberLocale
                )}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5">
              <span className="block text-[10.5px] text-[var(--text-muted)]">
                Autonomía
              </span>
              <strong className="font-black text-[var(--emerald)]">
                {rangeKm ? `~${rangeKm} km` : "—"}
              </strong>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          {moto.listing.officialUrl ? (
            <a
              href={moto.listing.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent-orange)] underline underline-offset-2"
            >
              <span>{t("detail.officialLink")}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isCompared && compareFull}
              onClick={() => onToggleCompare(moto)}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                isCompared
                  ? "bg-[var(--accent-orange)] text-white"
                  : "border border-[var(--accent-orange-border)] bg-[var(--accent-orange-light)] text-[var(--accent-orange)] disabled:opacity-50"
              }`}
            >
              {isCompared ? t("catalog.comparedBtn") : t("catalog.compareBtn")}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[var(--text-main)] px-4 py-2 text-xs font-bold text-[var(--bg-main)]"
            >
              {t("detail.close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
