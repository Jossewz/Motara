"use client";

import { useTranslations } from "next-intl";
import { LayoutGrid, List, Search } from "lucide-react";

export type QuickFilterKey =
  | "all"
  | "flat_foot"
  | "comfortable"
  | "in_budget"
  | "abs_cbs"
  | "fuel_saver"
  | "tax_exempt";

export type SortKey =
  | "match"
  | "ergonomics"
  | "price_asc"
  | "fuel_desc"
  | "seat_asc"
  | "cc_asc";

interface FilterControlsProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortKey;
  onSortChange: (sort: SortKey) => void;
  activeFilter: QuickFilterKey;
  onFilterChange: (filter: QuickFilterKey) => void;
  viewMode: "grid" | "table";
  onViewModeChange: (mode: "grid" | "table") => void;
  totalCount: number;
  filteredCount: number;
  hasTaxExemptBikes: boolean;
  hasBudgetSet: boolean;
}

export function FilterControls({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  activeFilter,
  onFilterChange,
  viewMode,
  onViewModeChange,
  totalCount,
  filteredCount,
  hasTaxExemptBikes,
  hasBudgetSet,
}: FilterControlsProps) {
  const t = useTranslations();

  const pills: Array<{ key: QuickFilterKey; label: string; visible: boolean }> = [
    { key: "all", label: `${t("filters.all")} (${totalCount})`, visible: true },
    { key: "flat_foot", label: t("filters.flatFoot"), visible: true },
    { key: "comfortable", label: t("filters.comfortable"), visible: true },
    { key: "in_budget", label: t("filters.inBudget"), visible: hasBudgetSet },
    { key: "abs_cbs", label: t("filters.absCbs"), visible: true },
    { key: "fuel_saver", label: t("filters.fuelSaver"), visible: true },
    { key: "tax_exempt", label: t("filters.taxExempt"), visible: hasTaxExemptBikes },
  ];

  return (
    <section
      aria-label={t("filters.sortLabel")}
      className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-xs sm:p-4"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card-elevated)] py-2 pl-9 pr-3 text-xs font-medium text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)] sm:text-sm"
          />
        </div>

        {/* Sort + View toggle */}
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-2">
            <label
              htmlFor="sort-select"
              className="text-[11px] font-bold text-[var(--text-muted)] whitespace-nowrap"
            >
              {t("filters.sortLabel")}:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortKey)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-card-elevated)] px-2.5 py-2 text-xs font-bold text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)]"
            >
              <option value="match">{t("filters.sortMatch")}</option>
              <option value="ergonomics">{t("filters.sortErgonomics")}</option>
              <option value="price_asc">{t("filters.sortPriceAsc")}</option>
              <option value="fuel_desc">{t("filters.sortFuelDesc")}</option>
              <option value="seat_asc">{t("filters.sortSeatAsc")}</option>
              <option value="cc_asc">{t("filters.sortCcAsc")}</option>
            </select>
          </div>

          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              title={t("filters.gridView")}
              aria-label={t("filters.gridView")}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-[var(--bg-card-elevated)] text-[var(--accent-orange)] shadow-xs"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              title={t("filters.tableView")}
              aria-label={t("filters.tableView")}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "table"
                  ? "bg-[var(--bg-card-elevated)] text-[var(--accent-orange)] shadow-xs"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter pills + count */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {pills
            .filter((p) => p.visible)
            .map((pill) => {
              const active = activeFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => onFilterChange(pill.key)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${
                    active
                      ? "border-[var(--accent-orange)] bg-[var(--accent-orange)] text-white"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
        </div>

        <span className="text-[11.5px] font-bold text-[var(--text-muted)]">
          {t("catalog.resultsCount", { count: filteredCount })}
        </span>
      </div>
    </section>
  );
}
