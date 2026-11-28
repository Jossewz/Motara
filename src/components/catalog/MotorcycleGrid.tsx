"use client";

import { useTranslations } from "next-intl";
import { Fuel, Link2, ShieldCheck } from "lucide-react";
import type { EnrichedMotorcycle } from "@/core/catalog/types";
import type { CountryProfile } from "@/core/countries/types";
import { formatFuelEfficiency, formatMoney } from "@/core/currency/converter";
import type { CountryCode } from "@/core/schemas/motorcycle";
import { BikeImage } from "../ui/BikeImage";
import { ERGO_BADGE_STYLE } from "../ui/badgeStyles";

interface MotorcycleGridProps {
  items: EnrichedMotorcycle[];
  baseCount: number;
  countryProfile: CountryProfile;
  monthlyKm: number;
  comparedIds: Set<string | number>;
  compareFull: boolean;
  onSelectDetail: (moto: EnrichedMotorcycle) => void;
  onToggleCompare: (moto: EnrichedMotorcycle) => void;
  onSwitchCountry: (country: CountryCode) => void;
  onClearFilters: () => void;
}

export function MotorcycleGrid({
  items,
  baseCount,
  countryProfile,
  monthlyKm,
  comparedIds,
  compareFull,
  onSelectDetail,
  onToggleCompare,
  onSwitchCountry,
  onClearFilters,
}: MotorcycleGridProps) {
  const t = useTranslations();

  if (baseCount === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-orange-light)] text-2xl">
          {countryProfile.flag}
        </div>
        <h3 className="mt-3 text-base font-black text-[var(--text-main)]">
          {t("catalog.emptyCountryTitle", {
            country: t(`countries.${countryProfile.code}`),
          })}
        </h3>
        <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          {t("catalog.emptyCountryDesc", {
            country: t(`countries.${countryProfile.code}`),
          })}
        </p>
        <button
          type="button"
          onClick={() => onSwitchCountry("CO")}
          className="mt-5 rounded-xl bg-[var(--accent-orange)] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[var(--accent-orange-hover)]"
        >
          {t("catalog.emptyCountrySwitchCo")}
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center">
        <h3 className="text-base font-black text-[var(--text-main)]">
          {t("catalog.emptyFilterTitle")}
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
          {t("catalog.emptyFilterDesc")}
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-main)] hover:bg-[var(--bg-subtle-hover)]"
        >
          {t("catalog.clearFilters")}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((moto) => {
        const isCompared = comparedIds.has(moto.id);
        const ergoStyle = ERGO_BADGE_STYLE[moto.ergonomics.badgeColor];
        const efficiency = moto.fuelEfficiencyKmL ?? 32;
        const rangeKm = moto.tankCapacityLiters
          ? Math.round(moto.tankCapacityLiters * efficiency)
          : null;

        return (
          <article
            key={moto.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xs transition hover:border-[var(--accent-orange-border)] hover:shadow-md"
          >
            <div>
              {/* Media box (fondo claro sutil para fotos de motos en ambos temas) */}
              <div
                onClick={() => onSelectDetail(moto)}
                className="relative cursor-pointer border-b border-[var(--border-light)] bg-[var(--bg-media)] p-4 pt-9"
              >
                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-zinc-900/85 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    {moto.brand}
                  </span>
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-zinc-700">
                    {moto.categoryLabel}
                  </span>
                </div>

                <div className="absolute right-3 top-3 flex items-center gap-1">
                  {moto.sourceType === "url_submission" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      <Link2 className="h-2.5 w-2.5" />
                      {t("catalog.urlAddedBadge")}
                    </span>
                  )}
                  <span className="rounded-full bg-[var(--accent-orange)] px-2.5 py-0.5 text-[10.5px] font-black text-white shadow-xs">
                    {t("catalog.matchLabel")} {moto.recommendation.totalPercent}%
                  </span>
                </div>

                <BikeImage
                  src={moto.imageUrl}
                  alt={`${moto.brand} ${moto.model}`}
                  className="mx-auto h-36 w-full object-contain"
                />
              </div>

              {/* Dynamic seat strip */}
              <div
                className="flex items-center justify-between border-b px-3.5 py-1.5 text-[11px] font-bold"
                style={{
                  backgroundColor: ergoStyle.bg,
                  color: ergoStyle.color,
                  borderColor: ergoStyle.border,
                }}
              >
                <span>
                  {t("catalog.seatLabel")}:{" "}
                  <strong>
                    {moto.seatHeightMm
                      ? `${moto.seatHeightMm} mm`
                      : t("catalog.seatUnknown")}
                  </strong>
                </span>
                <span>
                  {t(`catalog.tiers.${moto.ergonomics.tier}.verdict`)} (
                  <strong>{moto.ergonomics.score}/10</strong>)
                </span>
              </div>

              <div className="space-y-3 p-4">
                {/* Title & quick specs */}
                <div>
                  <h3 className="text-base font-black tracking-tight text-[var(--text-main)]">
                    {moto.model}
                  </h3>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--text-muted)]">
                    {moto.displacementCc} cc
                    {moto.weightKg ? ` · ${moto.weightKg} kg` : ""}
                    {moto.powerHp ? ` · ${moto.powerHp} HP` : ""}
                  </p>
                </div>

                {/* Price breakdown */}
                <div className="rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                      {t("catalog.onRoadLabel")}:
                    </span>
                    <strong className="text-base font-black text-[var(--accent-orange)]">
                      {formatMoney(
                        moto.costs.totalOnRoad,
                        moto.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </strong>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{t("catalog.basePriceLabel")}:</span>
                    <span className="font-semibold text-[var(--text-secondary)]">
                      {formatMoney(
                        moto.costs.basePriceLocal,
                        moto.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{t("catalog.extrasLabel")}:</span>
                    <span className="font-bold text-[var(--emerald)]">
                      +{" "}
                      {formatMoney(
                        moto.costs.totalExtras,
                        moto.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </span>
                  </div>
                </div>

                {/* Dynamic ergonomics bar */}
                <div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(20, moto.ergonomics.score * 10))}%`,
                        backgroundColor: ergoStyle.color,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                    {t(`catalog.tiers.${moto.ergonomics.tier}.posture`)}
                  </p>
                </div>

                {/* Fuel & brakes */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--bg-card-elevated)] p-2.5">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-[var(--text-muted)]">
                      <Fuel className="h-3 w-3" />
                      {t("catalog.consumptionLabel")}
                    </span>
                    <div className="mt-0.5 text-xs font-extrabold text-[var(--text-main)]">
                      {formatFuelEfficiency(efficiency, countryProfile.fuelUnit)}
                    </div>
                    {rangeKm && (
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {t("catalog.tankRange", { km: rangeKm })}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--border-light)] bg-[var(--bg-card-elevated)] p-2.5">
                    <span className="text-[10px] font-bold text-[var(--text-muted)]">
                      {t("catalog.monthlyFuelLabel", { km: monthlyKm })}
                    </span>
                    <div className="mt-0.5 text-xs font-extrabold text-[var(--accent-orange)]">
                      {formatMoney(
                        moto.costs.estimatedMonthlyFuelCost,
                        moto.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border-light)] pt-2 text-[11px]">
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--text-muted)]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--emerald)]" />
                    {t("catalog.brakesLabel")}:
                  </span>
                  <span className="truncate text-right font-bold text-[var(--text-main)]">
                    {moto.brakes}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-light)] bg-[var(--bg-subtle)] p-3">
              <button
                type="button"
                onClick={() => onSelectDetail(moto)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2 text-xs font-extrabold text-[var(--text-main)] transition hover:bg-[var(--bg-card-elevated)]"
              >
                {t("catalog.detailsBtn")}
              </button>
              <button
                type="button"
                disabled={!isCompared && compareFull}
                onClick={() => onToggleCompare(moto)}
                className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                  isCompared
                    ? "bg-[var(--accent-orange)] text-white"
                    : compareFull
                    ? "cursor-not-allowed border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] opacity-60"
                    : "border border-[var(--accent-orange-border)] bg-[var(--accent-orange-light)] text-[var(--accent-orange)] hover:bg-[var(--accent-orange)] hover:text-white"
                }`}
              >
                {isCompared
                  ? t("catalog.comparedBtn")
                  : compareFull
                  ? t("catalog.compareFullBtn")
                  : t("catalog.compareBtn")}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
