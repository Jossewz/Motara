"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Scale, Trophy, X } from "lucide-react";
import type { EnrichedMotorcycle } from "@/core/catalog/types";
import type { CountryProfile } from "@/core/countries/types";
import { formatFuelEfficiency, formatMoney } from "@/core/currency/converter";
import { BikeImage } from "../ui/BikeImage";
import { ERGO_BADGE_STYLE } from "../ui/badgeStyles";

interface CompareModalProps {
  isOpen: boolean;
  bikes: EnrichedMotorcycle[];
  countryProfile: CountryProfile;
  onClose: () => void;
  onRemove: (id: string | number) => void;
}

export function CompareModal({
  isOpen,
  bikes,
  countryProfile,
  onClose,
  onRemove,
}: CompareModalProps) {
  const t = useTranslations();

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const bestMatch = Math.max(...bikes.map((b) => b.recommendation.totalPercent), -1);
  const lowestOnRoad = Math.min(...bikes.map((b) => b.costs.totalOnRoad), Infinity);
  const bestErgo = Math.max(...bikes.map((b) => b.ergonomics.score), -1);
  const bestFuel = Math.max(
    ...bikes.map((b) => b.fuelEfficiencyKmL ?? 0),
    -1
  );
  const knownWeights = bikes
    .map((b) => b.weightKg)
    .filter((w): w is number => typeof w === "number" && w > 0);
  const lowestWeight =
    knownWeights.length > 0 ? Math.min(...knownWeights) : Infinity;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2.5 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("detail.close")}
          className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-10">
          <h2 className="flex items-center gap-2 text-lg font-black text-[var(--text-main)] sm:text-xl">
            <Scale className="h-5 w-5 text-[var(--accent-orange)]" />
            {t("compare.modalTitle")}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {t("compare.modalSubtitle")}
          </p>
          {bikes.length > 1 && (
            <p className="mt-1.5 text-[11px] font-bold text-[var(--accent-orange)] md:hidden">
              {t("compare.mobileSwipeHint")}
            </p>
          )}
        </div>

        {bikes.length === 0 ? (
          <div className="my-10 text-center">
            <p className="text-base font-black text-[var(--text-main)]">
              {t("compare.emptyTitle")}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-muted)]">
              {t("compare.emptyDesc")}
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-auto rounded-2xl border border-[var(--border-light)] snap-x snap-mandatory">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-[var(--border)]">
                  <th className="sticky left-0 z-20 w-[118px] min-w-[118px] bg-[var(--bg-subtle)] p-3 text-[11px] font-extrabold uppercase tracking-wide text-[var(--text-secondary)] sm:w-[155px] sm:min-w-[155px]">
                    {t("compare.feature")}
                  </th>
                  {bikes.map((bike) => (
                    <th
                      key={bike.id}
                      className="relative min-w-[168px] snap-start border-l border-[var(--border-light)] bg-[var(--bg-card-elevated)] p-3 text-center sm:min-w-[195px]"
                    >
                      <button
                        type="button"
                        onClick={() => onRemove(bike.id)}
                        title={t("compare.remove")}
                        aria-label={`${t("compare.remove")} ${bike.model}`}
                        className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--rose-border)] bg-[var(--rose-bg)] text-[var(--rose)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>

                      <div className="mx-auto mb-2 flex h-16 w-28 items-center justify-center rounded-xl bg-[var(--bg-media)] p-1.5">
                        <BikeImage
                          src={bike.imageUrl}
                          alt={bike.model}
                          className="max-h-14 w-full object-contain"
                        />
                      </div>
                      <span className="block text-[10px] font-extrabold uppercase text-[var(--accent-orange)]">
                        {bike.brand}
                      </span>
                      <span className="block text-xs font-black text-[var(--text-main)] sm:text-sm">
                        {bike.model}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border-light)]">
                {/* Match % */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-extrabold text-[var(--text-main)]">
                    {t("compare.rowMatch")}
                  </td>
                  {bikes.map((b) => {
                    const isBest =
                      bikes.length > 1 && b.recommendation.totalPercent === bestMatch;
                    return (
                      <td
                        key={b.id}
                        className={`border-l border-[var(--border-light)] p-3 text-center font-black ${
                          isBest
                            ? "bg-[var(--emerald-bg)] text-[var(--emerald)]"
                            : "text-[var(--accent-orange)]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {isBest && <Trophy className="h-3.5 w-3.5" />}
                          {b.recommendation.totalPercent}%
                        </span>
                      </td>
                    );
                  })}
                </tr>

                {/* On-road total */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-extrabold text-[var(--accent-orange)]">
                    {t("compare.rowOnRoad")}
                  </td>
                  {bikes.map((b) => {
                    const isBest =
                      bikes.length > 1 && b.costs.totalOnRoad === lowestOnRoad;
                    return (
                      <td
                        key={b.id}
                        className={`border-l border-[var(--border-light)] p-3 text-center font-black ${
                          isBest
                            ? "bg-[var(--emerald-bg)] text-[var(--emerald)]"
                            : "text-[var(--text-main)]"
                        }`}
                      >
                        {formatMoney(
                          b.costs.totalOnRoad,
                          b.costs.currency,
                          countryProfile.numberLocale
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Base price */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowBase")}
                  </td>
                  {bikes.map((b) => (
                    <td
                      key={b.id}
                      className="border-l border-[var(--border-light)] p-3 text-center font-bold text-[var(--text-main)]"
                    >
                      {formatMoney(
                        b.costs.basePriceLocal,
                        b.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </td>
                  ))}
                </tr>

                {/* Extras */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowExtras")}
                  </td>
                  {bikes.map((b) => (
                    <td
                      key={b.id}
                      className="border-l border-[var(--border-light)] p-3 text-center font-extrabold text-[var(--emerald)]"
                    >
                      +{" "}
                      {formatMoney(
                        b.costs.totalExtras,
                        b.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </td>
                  ))}
                </tr>

                {/* Seat height */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-extrabold text-[var(--text-main)]">
                    {t("compare.rowSeat")}
                  </td>
                  {bikes.map((b) => (
                    <td
                      key={b.id}
                      className="border-l border-[var(--border-light)] p-3 text-center font-black text-[var(--text-main)]"
                    >
                      {b.seatHeightMm ? `${b.seatHeightMm} mm` : t("catalog.seatUnknown")}
                    </td>
                  ))}
                </tr>

                {/* Ergonomics */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-extrabold text-[var(--text-main)]">
                    {t("compare.rowErgo")}
                  </td>
                  {bikes.map((b) => {
                    const style = ERGO_BADGE_STYLE[b.ergonomics.badgeColor];
                    const isBest =
                      bikes.length > 1 && b.ergonomics.score === bestErgo;
                    return (
                      <td
                        key={b.id}
                        className={`border-l border-[var(--border-light)] p-3 text-center ${
                          isBest ? "bg-[var(--emerald-bg)]/40" : ""
                        }`}
                      >
                        <span
                          className="inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold"
                          style={{
                            color: style.color,
                            backgroundColor: style.bg,
                            borderColor: style.border,
                          }}
                        >
                          {t(`catalog.tiers.${b.ergonomics.tier}.verdict`)} (
                          {b.ergonomics.score}/10)
                        </span>
                      </td>
                    );
                  })}
                </tr>

                {/* Fuel economy */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowFuel")}
                  </td>
                  {bikes.map((b) => {
                    const eff = b.fuelEfficiencyKmL ?? 32;
                    const isBest = bikes.length > 1 && eff === bestFuel;
                    return (
                      <td
                        key={b.id}
                        className={`border-l border-[var(--border-light)] p-3 text-center font-extrabold ${
                          isBest
                            ? "bg-[var(--emerald-bg)] text-[var(--emerald)]"
                            : "text-[var(--amber)]"
                        }`}
                      >
                        {formatFuelEfficiency(eff, countryProfile.fuelUnit)}
                      </td>
                    );
                  })}
                </tr>

                {/* Monthly fuel */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowMonthlyFuel")}
                  </td>
                  {bikes.map((b) => (
                    <td
                      key={b.id}
                      className="border-l border-[var(--border-light)] p-3 text-center font-bold text-[var(--text-main)]"
                    >
                      {formatMoney(
                        b.costs.estimatedMonthlyFuelCost,
                        b.costs.currency,
                        countryProfile.numberLocale
                      )}
                    </td>
                  ))}
                </tr>

                {/* Brakes */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowBrakes")}
                  </td>
                  {bikes.map((b) => (
                    <td
                      key={b.id}
                      className="border-l border-[var(--border-light)] p-3 text-center text-[11px] font-semibold text-[var(--text-main)]"
                    >
                      {b.brakes}
                    </td>
                  ))}
                </tr>

                {/* Engine */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowEngine")}
                  </td>
                  {bikes.map((b) => (
                    <td
                      key={b.id}
                      className="border-l border-[var(--border-light)] p-3 text-center font-bold text-[var(--text-main)]"
                    >
                      {b.displacementCc} cc
                      {b.powerHp ? ` (${b.powerHp} HP)` : ""}
                    </td>
                  ))}
                </tr>

                {/* Weight */}
                <tr>
                  <td className="sticky left-0 z-10 bg-[var(--bg-subtle)] p-3 font-semibold text-[var(--text-secondary)]">
                    {t("compare.rowWeight")}
                  </td>
                  {bikes.map((b) => {
                    const isBest =
                      bikes.length > 1 && b.weightKg === lowestWeight;
                    return (
                      <td
                        key={b.id}
                        className={`border-l border-[var(--border-light)] p-3 text-center font-bold ${
                          isBest
                            ? "bg-[var(--emerald-bg)] text-[var(--emerald)]"
                            : "text-[var(--text-main)]"
                        }`}
                      >
                        {b.weightKg ? `${b.weightKg} kg` : "—"}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
