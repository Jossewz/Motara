"use client";

import { useTranslations } from "next-intl";
import { Scale, Trash2, X } from "lucide-react";
import type { EnrichedMotorcycle } from "@/core/catalog/types";

interface CompareDockProps {
  bikes: EnrichedMotorcycle[];
  onRemove: (id: string | number) => void;
  onClear: () => void;
  onOpen: () => void;
}

export function CompareDock({ bikes, onRemove, onClear, onOpen }: CompareDockProps) {
  const t = useTranslations("compare");

  if (bikes.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card-elevated)]/95 p-3 shadow-2xl backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[var(--text-main)]">
            <Scale className="h-4 w-4 text-[var(--accent-orange)]" />
            {t("dockCount", { count: bikes.length })}
          </span>

          <div className="flex flex-wrap items-center gap-1">
            {bikes.map((bike) => (
              <span
                key={bike.id}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-main)]"
              >
                <span className="max-w-[110px] truncate">{bike.model}</span>
                <button
                  type="button"
                  onClick={() => onRemove(bike.id)}
                  aria-label={`${t("remove")} ${bike.model}`}
                  className="text-[var(--text-muted)] hover:text-[var(--rose)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--rose)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("dockClear")}</span>
          </button>
          <button
            type="button"
            onClick={onOpen}
            className="rounded-xl bg-[var(--accent-orange)] px-4 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[var(--accent-orange-hover)]"
          >
            {t("dockOpen")} →
          </button>
        </div>
      </div>
    </div>
  );
}
