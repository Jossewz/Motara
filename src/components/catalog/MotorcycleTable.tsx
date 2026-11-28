"use client";

import { useTranslations } from "next-intl";
import type { EnrichedMotorcycle } from "@/core/catalog/types";
import type { CountryProfile } from "@/core/countries/types";
import { formatFuelEfficiency, formatMoney } from "@/core/currency/converter";
import { ERGO_BADGE_STYLE } from "../ui/badgeStyles";

interface MotorcycleTableProps {
  items: EnrichedMotorcycle[];
  countryProfile: CountryProfile;
  comparedIds: Set<string | number>;
  compareFull: boolean;
  onSelectDetail: (moto: EnrichedMotorcycle) => void;
  onToggleCompare: (moto: EnrichedMotorcycle) => void;
}

export function MotorcycleTable({
  items,
  countryProfile,
  comparedIds,
  compareFull,
  onSelectDetail,
  onToggleCompare,
}: MotorcycleTableProps) {
  const t = useTranslations();

  if (items.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[11px] font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
              <th className="sticky left-0 z-10 bg-[var(--bg-subtle)] px-3.5 py-3">
                {t("catalog.tableModel")}
              </th>
              <th className="px-3 py-3">{t("catalog.tableMatch")}</th>
              <th className="px-3 py-3">{t("catalog.tableOnRoad")}</th>
              <th className="px-3 py-3">{t("catalog.tableBase")}</th>
              <th className="px-3 py-3">{t("catalog.tableSeat")}</th>
              <th className="px-3 py-3">{t("catalog.tableErgo")}</th>
              <th className="px-3 py-3">{t("catalog.tableFuel")}</th>
              <th className="px-3 py-3">{t("catalog.tableBrakes")}</th>
              <th className="px-3 py-3">{t("catalog.tableCc")}</th>
              <th className="px-3 py-3 text-right">{t("catalog.tableAction")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light)]">
            {items.map((moto) => {
              const isCompared = comparedIds.has(moto.id);
              const ergoStyle = ERGO_BADGE_STYLE[moto.ergonomics.badgeColor];
              return (
                <tr
                  key={moto.id}
                  className="transition hover:bg-[var(--bg-subtle)]/50"
                >
                  <td className="sticky left-0 z-10 bg-[var(--bg-card)] px-3.5 py-3 font-extrabold text-[var(--text-main)]">
                    <span className="block text-[10px] uppercase text-[var(--accent-orange)]">
                      {moto.brand}
                    </span>
                    <span className="whitespace-nowrap">{moto.model}</span>
                  </td>
                  <td className="px-3 py-3 font-black text-[var(--accent-orange)] whitespace-nowrap">
                    {moto.recommendation.totalPercent}%
                  </td>
                  <td className="px-3 py-3 font-black text-[var(--text-main)] whitespace-nowrap">
                    {formatMoney(
                      moto.costs.totalOnRoad,
                      moto.costs.currency,
                      countryProfile.numberLocale
                    )}
                  </td>
                  <td className="px-3 py-3 text-[var(--text-secondary)] whitespace-nowrap">
                    {formatMoney(
                      moto.costs.basePriceLocal,
                      moto.costs.currency,
                      countryProfile.numberLocale
                    )}
                  </td>
                  <td className="px-3 py-3 font-bold whitespace-nowrap">
                    {moto.seatHeightMm ? `${moto.seatHeightMm} mm` : t("catalog.seatUnknown")}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span
                      className="inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold"
                      style={{
                        color: ergoStyle.color,
                        backgroundColor: ergoStyle.bg,
                        borderColor: ergoStyle.border,
                      }}
                    >
                      {t(`catalog.tiers.${moto.ergonomics.tier}.verdict`)}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-bold text-[var(--amber)] whitespace-nowrap">
                    {formatFuelEfficiency(
                      moto.fuelEfficiencyKmL ?? 32,
                      countryProfile.fuelUnit
                    )}
                  </td>
                  <td className="max-w-[190px] truncate px-3 py-3 text-[var(--text-secondary)]">
                    {moto.brakes}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {moto.displacementCc} cc
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectDetail(moto)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-main)] hover:bg-[var(--bg-subtle-hover)]"
                      >
                        {t("catalog.detailsBtn")}
                      </button>
                      <button
                        type="button"
                        disabled={!isCompared && compareFull}
                        onClick={() => onToggleCompare(moto)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                          isCompared
                            ? "bg-[var(--accent-orange)] text-white"
                            : "bg-[var(--accent-orange-light)] text-[var(--accent-orange)] disabled:opacity-50"
                        }`}
                      >
                        {isCompared ? "✓" : "+"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
