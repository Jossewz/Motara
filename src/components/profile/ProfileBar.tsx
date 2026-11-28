"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronUp, RotateCcw, Ruler, SlidersHorizontal } from "lucide-react";
import { getCountryProfile } from "@/core/countries/registry";
import { formatMoney } from "@/core/currency/converter";
import { estimateInseamMm } from "@/core/ergonomics/calculator";
import type {
  ExperienceLevel,
  RiderProfile,
  RidingUse,
} from "@/core/schemas/motorcycle";

interface ProfileBarProps {
  profile: RiderProfile;
  onChange: (next: RiderProfile) => void;
  onReset: () => void;
}

const RIDING_USES: RidingUse[] = ["city", "work", "highway", "adventure", "first_bike"];
const EXPERIENCE_LEVELS: ExperienceLevel[] = ["beginner", "intermediate", "advanced"];

export function ProfileBar({ profile, onChange, onReset }: ProfileBarProps) {
  const t = useTranslations();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showExactInseam, setShowExactInseam] = useState(
    Boolean(profile.inseamMm)
  );

  const countryProfile = getCountryProfile(profile.country);
  const effectiveInseam = estimateInseamMm(profile.heightCm, profile.inseamMm);

  return (
    <section
      aria-label={t("profile.title")}
      className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 shadow-xs sm:p-4"
    >
      {/* Mobile compact summary header */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[var(--text-main)]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
          <span>{profile.heightCm} cm</span>
          <span className="text-[var(--text-muted)]">·</span>
          <span>{t(`uses.${profile.ridingUse}`)}</span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="text-[var(--accent-orange)]">
            {profile.maxBudgetLocal
              ? formatMoney(
                  profile.maxBudgetLocal,
                  countryProfile.defaultCurrency,
                  countryProfile.numberLocale
                )
              : t("profile.budgetNoLimit")}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-main)]"
        >
          <span>{mobileOpen ? t("profile.toggleCollapse") : t("profile.toggleExpand")}</span>
          {mobileOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Controls body (always visible on md+, collapsible on mobile) */}
      <div className={`${mobileOpen ? "mt-4 block" : "hidden"} md:block`}>
        <div className="grid gap-4 md:grid-cols-12 md:items-start">
          {/* Height & Inseam (4 cols) */}
          <div className="rounded-xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3 md:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-main)]">
                <Ruler className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
                {t("profile.heightLabel")}
              </span>
              <strong className="text-sm font-black text-[var(--accent-orange)]">
                {profile.heightCm} cm ({(profile.heightCm / 100).toFixed(2)} m)
              </strong>
            </div>

            <input
              type="range"
              min={145}
              max={205}
              step={1}
              value={profile.heightCm}
              onChange={(e) =>
                onChange({ ...profile, heightCm: Number(e.target.value) })
              }
              aria-label={t("profile.heightLabel")}
              className="mt-2 h-1.5 w-full cursor-pointer accent-[var(--accent-orange)]"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[var(--text-secondary)]">
                {t("profile.inseamAuto")}:{" "}
                <strong className="text-[var(--text-main)]">{effectiveInseam} mm</strong>
              </span>

              {!showExactInseam ? (
                <button
                  type="button"
                  onClick={() => setShowExactInseam(true)}
                  className="font-bold text-[var(--accent-orange)] underline-offset-2 hover:underline"
                >
                  {t("profile.inseamExactToggle")}
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={550}
                    max={1050}
                    value={profile.inseamMm ?? effectiveInseam}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChange({
                        ...profile,
                        inseamMm:
                          Number.isFinite(val) && val >= 550 && val <= 1050
                            ? val
                            : undefined,
                      });
                    }}
                    className="w-20 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-0.5 text-xs font-bold text-[var(--text-main)]"
                  />
                  <span className="text-[var(--text-muted)]">mm</span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExactInseam(false);
                      onChange({ ...profile, inseamMm: undefined });
                    }}
                    className="font-bold text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  >
                    {t("profile.inseamAutoReset")}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Use & Experience (4 cols) */}
          <div className="space-y-2.5 md:col-span-4">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                {t("profile.useLabel")}
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {RIDING_USES.map((use) => {
                  const active = profile.ridingUse === use;
                  return (
                    <button
                      key={use}
                      type="button"
                      onClick={() => onChange({ ...profile, ridingUse: use })}
                      className={`rounded-full border px-2.5 py-1 text-xs font-bold transition ${
                        active
                          ? "border-[var(--accent-orange)] bg-[var(--accent-orange)] text-white"
                          : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]"
                      }`}
                    >
                      {t(`uses.${use}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                {t("profile.expLabel")}
              </span>
              <div className="mt-1.5 inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5">
                {EXPERIENCE_LEVELS.map((exp) => {
                  const active = profile.experienceLevel === exp;
                  return (
                    <button
                      key={exp}
                      type="button"
                      onClick={() => onChange({ ...profile, experienceLevel: exp })}
                      className={`rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition ${
                        active
                          ? "bg-[var(--bg-card-elevated)] text-[var(--text-main)] shadow-xs"
                          : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                      }`}
                    >
                      {t(`experience.${exp}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Budget & Monthly Km (4 cols) */}
          <div className="space-y-2.5 md:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  {t("profile.budgetLabel")} ({countryProfile.defaultCurrency})
                </span>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--accent-orange)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t("profile.reset")}
                </button>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ ...profile, maxBudgetLocal: undefined })}
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition ${
                    !profile.maxBudgetLocal
                      ? "border-[var(--accent-orange)] bg-[var(--accent-orange-light)] text-[var(--accent-orange)]"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {t("profile.budgetNoLimit")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...profile,
                      maxBudgetLocal: countryProfile.quickBudgetThresholds.economicMax,
                    })
                  }
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition ${
                    profile.maxBudgetLocal ===
                    countryProfile.quickBudgetThresholds.economicMax
                      ? "border-[var(--accent-orange)] bg-[var(--accent-orange-light)] text-[var(--accent-orange)]"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  ≤{" "}
                  {formatMoney(
                    countryProfile.quickBudgetThresholds.economicMax,
                    countryProfile.defaultCurrency,
                    countryProfile.numberLocale
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...profile,
                      maxBudgetLocal: countryProfile.quickBudgetThresholds.midMax,
                    })
                  }
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition ${
                    profile.maxBudgetLocal ===
                    countryProfile.quickBudgetThresholds.midMax
                      ? "border-[var(--accent-orange)] bg-[var(--accent-orange-light)] text-[var(--accent-orange)]"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  ≤{" "}
                  {formatMoney(
                    countryProfile.quickBudgetThresholds.midMax,
                    countryProfile.defaultCurrency,
                    countryProfile.numberLocale
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                placeholder={t("profile.budgetNoLimit")}
                value={profile.maxBudgetLocal ?? ""}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChange({
                    ...profile,
                    maxBudgetLocal: val ? Math.max(0, Number(val)) : undefined,
                  });
                }}
                aria-label={t("profile.budgetLabel")}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)]"
              />
              <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5">
                <input
                  type="number"
                  min={50}
                  max={10000}
                  step={50}
                  value={profile.monthlyKm}
                  onChange={(e) =>
                    onChange({
                      ...profile,
                      monthlyKm: Math.max(50, Number(e.target.value) || 900),
                    })
                  }
                  aria-label={t("profile.monthlyKmLabel")}
                  className="w-14 bg-transparent text-right text-xs font-bold text-[var(--text-main)] outline-none"
                />
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  km/mes
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
