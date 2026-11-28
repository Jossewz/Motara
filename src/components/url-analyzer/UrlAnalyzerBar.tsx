"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle2, Link2, Loader2, Sparkles, X } from "lucide-react";
import type { CatalogMotorcycle } from "@/core/catalog/types";
import { getCountryProfile } from "@/core/countries/registry";
import type { OnRoadCostBreakdown } from "@/core/countries/types";
import { formatMoney } from "@/core/currency/converter";
import type { ErgonomicsEvaluation } from "@/core/ergonomics/calculator";
import type { RecommendationScore } from "@/core/recommendation/scorer";
import type {
  CurrencyCode,
  RiderProfile,
  UrlExtractionResult,
} from "@/core/schemas/motorcycle";

interface UrlAnalyzeResponse {
  cached: boolean;
  providerUsed: string;
  normalizedUrl: string;
  extraction: UrlExtractionResult;
  conversion: {
    sourcePrice: number | null;
    sourceCurrency: CurrencyCode;
    localCurrency: CurrencyCode;
    convertedBasePrice: number | null;
  };
  costs: OnRoadCostBreakdown | null;
  ergonomics: ErgonomicsEvaluation;
  recommendation: RecommendationScore;
}

interface EditableDraft {
  basePrice: string;
  seatHeightMm: string;
  weightKg: string;
  fuelEfficiencyKmL: string;
}

interface UrlAnalyzerBarProps {
  profile: RiderProfile;
  onIntegrateBike: (bike: CatalogMotorcycle, alsoCompare: boolean) => void;
}

export function UrlAnalyzerBar({ profile, onIntegrateBike }: UrlAnalyzerBarProps) {
  const t = useTranslations();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UrlAnalyzeResponse | null>(null);
  const [draft, setDraft] = useState<EditableDraft>({
    basePrice: "",
    seatHeightMm: "",
    weightKg: "",
    fuelEfficiencyKmL: "",
  });

  const countryProfile = getCountryProfile(profile.country);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          country: profile.country,
          heightCm: profile.heightCm,
          inseamMm: profile.inseamMm,
          ridingUse: profile.ridingUse,
          experienceLevel: profile.experienceLevel,
          monthlyKm: profile.monthlyKm,
          maxBudgetLocal: profile.maxBudgetLocal,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        if (payload?.code === "NO_AI_KEY") {
          setError(t("urlAnalyzer.noAiKeyNotice"));
        } else {
          setError(payload?.error || "Error al analizar el enlace");
        }
        return;
      }

      const typed = payload as UrlAnalyzeResponse;
      const initialPrice =
        typed.conversion.convertedBasePrice ?? typed.extraction.rawPrice ?? null;

      setDraft({
        basePrice: initialPrice !== null && initialPrice > 0 ? String(Math.round(initialPrice)) : "",
        seatHeightMm:
          typed.extraction.seatHeightMm !== null
            ? String(typed.extraction.seatHeightMm)
            : "",
        weightKg:
          typed.extraction.weightKg !== null ? String(typed.extraction.weightKg) : "",
        fuelEfficiencyKmL:
          typed.extraction.fuelEfficiencyKmL !== null
            ? String(typed.extraction.fuelEfficiencyKmL)
            : "",
      });
      setResult(typed);
    } catch {
      setError("No pudimos conectar con el servidor para analizar la URL.");
    } finally {
      setLoading(false);
    }
  }

  function parseOptionalNumber(raw: string): number | null {
    const num = Number(raw.trim());
    return raw.trim() !== "" && Number.isFinite(num) && num > 0 ? num : null;
  }

  async function handleSave(alsoCompare: boolean) {
    if (!result) return;

    const basePriceNum = Math.round(Number(draft.basePrice.trim()));
    if (!Number.isFinite(basePriceNum) || basePriceNum <= 0) {
      setError(t("urlAnalyzer.priceRequired"));
      return;
    }

    const ext = result.extraction;
    const slugBase = `${ext.brand}-${ext.model}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const seatHeightMm = parseOptionalNumber(draft.seatHeightMm);
    const weightKg = parseOptionalNumber(draft.weightKg);
    const fuelEfficiencyKmL = parseOptionalNumber(draft.fuelEfficiencyKmL);

    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/motorcycles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specs: {
            slug: slugBase,
            brand: ext.brand,
            model: ext.model,
            category: ext.category,
            categoryLabel: ext.categoryLabel,
            displacementCc: ext.displacementCc,
            seatHeightMm: seatHeightMm !== null ? Math.round(seatHeightMm) : null,
            weightKg,
            powerHp: ext.powerHp,
            torqueNm: ext.torqueNm,
            brakes: ext.brakes,
            hasAbs: ext.hasAbs,
            hasCbs: ext.hasCbs,
            fuelSupply: ext.fuelSupply ?? undefined,
            cooling: ext.cooling ?? undefined,
            tankCapacityLiters: ext.tankCapacityLiters,
            fuelEfficiencyKmL,
            imageUrl: ext.imageUrl ?? undefined,
            pros: ext.pros,
            cons: ext.cons,
          },
          country: profile.country,
          basePrice: basePriceNum,
          currency: result.conversion.localCurrency,
          officialUrl: result.normalizedUrl,
          normalizedUrl: result.normalizedUrl,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setError(payload?.error || "Error al guardar la motocicleta.");
        return;
      }

      onIntegrateBike(payload.item as CatalogMotorcycle, alsoCompare);
      setResult(null);
      setUrl("");
    } catch {
      setError("No pudimos guardar la motocicleta en PostgreSQL.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--accent-orange-border)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-orange-light)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--accent-orange)]">
            <Sparkles className="h-3 w-3" />
            <span>{t("urlAnalyzer.badge")}</span>
          </div>
          <h2 className="text-sm font-black text-[var(--text-main)] sm:text-base">
            {t("urlAnalyzer.title")}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {t("urlAnalyzer.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-xl">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t("urlAnalyzer.placeholder")}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card-elevated)] py-2.5 pl-9 pr-3 text-xs font-medium text-[var(--text-main)] outline-none transition focus:border-[var(--accent-orange)] sm:text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading || saving}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent-orange)] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[var(--accent-orange-hover)] disabled:opacity-60 sm:text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("urlAnalyzer.analyzing")}</span>
              </>
            ) : (
              <span>{t("urlAnalyzer.button")}</span>
            )}
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-bg)] p-3 text-xs font-semibold text-[var(--amber)]">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} aria-label={t("urlAnalyzer.close")}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-2xl border border-[var(--emerald-border)] bg-[var(--bg-subtle)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--emerald-bg)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--emerald)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t("urlAnalyzer.readyBadge")}
                </span>
                <span className="rounded-full bg-[var(--accent-orange-light)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--accent-orange)]">
                  {t("catalog.matchLabel")} {result.recommendation.totalPercent}%
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-black text-[var(--text-main)]">
                {result.extraction.brand} {result.extraction.model}
              </h3>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {result.extraction.displacementCc} cc ·{" "}
                {result.extraction.seatHeightMm
                  ? `${result.extraction.seatHeightMm} mm`
                  : t("catalog.seatUnknown")}{" "}
                · {t(`catalog.tiers.${result.ergonomics.tier}.verdict`)}
              </p>
            </div>

            <div className="text-left sm:text-right">
              {result.conversion.convertedBasePrice !== null ? (
                <>
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {t("urlAnalyzer.sourcePrice")}:{" "}
                    {formatMoney(
                      result.conversion.sourcePrice ?? 0,
                      result.conversion.sourceCurrency,
                      countryProfile.numberLocale
                    )}
                  </div>
                  <div className="text-sm font-black text-[var(--accent-orange)]">
                    {t("urlAnalyzer.convertedPrice")}:{" "}
                    {formatMoney(
                      result.costs?.totalOnRoad ?? result.conversion.convertedBasePrice,
                      result.conversion.localCurrency,
                      countryProfile.numberLocale
                    )}
                  </div>
                </>
              ) : (
                <span className="text-xs font-bold text-[var(--amber)]">
                  {t("urlAnalyzer.noPriceDetected")}
                </span>
              )}
            </div>
          </div>

          {result.extraction.missingFields.length > 0 && (
            <p className="mt-2.5 text-[11.5px] font-semibold text-[var(--amber)]">
              {t("urlAnalyzer.missingWarning")}{" "}
              {result.extraction.missingFields.join(", ")}
            </p>
          )}

          {/* Edición rápida previa a guardar en PostgreSQL */}
          <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-3">
            <p className="mb-2 text-[11px] font-bold text-[var(--text-secondary)]">
              {t("urlAnalyzer.editFieldsHint")}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block space-y-1 text-[11px] font-bold text-[var(--text-muted)]">
                <span>
                  {t("urlAnalyzer.fieldBasePrice", {
                    currency: result.conversion.localCurrency,
                  })}
                </span>
                <input
                  type="number"
                  min={1}
                  value={draft.basePrice}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, basePrice: e.target.value }))
                  }
                  className={`w-full rounded-lg border bg-[var(--bg-card-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)] ${
                    !draft.basePrice
                      ? "border-[var(--amber)]"
                      : "border-[var(--border)]"
                  }`}
                />
              </label>

              <label className="block space-y-1 text-[11px] font-bold text-[var(--text-muted)]">
                <span>{t("urlAnalyzer.fieldSeatMm")}</span>
                <input
                  type="number"
                  min={550}
                  max={1000}
                  value={draft.seatHeightMm}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, seatHeightMm: e.target.value }))
                  }
                  className={`w-full rounded-lg border bg-[var(--bg-card-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)] ${
                    !draft.seatHeightMm
                      ? "border-[var(--amber)]"
                      : "border-[var(--border)]"
                  }`}
                />
              </label>

              <label className="block space-y-1 text-[11px] font-bold text-[var(--text-muted)]">
                <span>{t("urlAnalyzer.fieldWeightKg")}</span>
                <input
                  type="number"
                  min={60}
                  max={450}
                  step="0.1"
                  value={draft.weightKg}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, weightKg: e.target.value }))
                  }
                  className={`w-full rounded-lg border bg-[var(--bg-card-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)] ${
                    !draft.weightKg
                      ? "border-[var(--amber)]"
                      : "border-[var(--border)]"
                  }`}
                />
              </label>

              <label className="block space-y-1 text-[11px] font-bold text-[var(--text-muted)]">
                <span>{t("urlAnalyzer.fieldFuelKmL")}</span>
                <input
                  type="number"
                  min={5}
                  max={120}
                  step="0.1"
                  value={draft.fuelEfficiencyKmL}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      fuelEfficiencyKmL: e.target.value,
                    }))
                  }
                  className={`w-full rounded-lg border bg-[var(--bg-card-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-main)] outline-none focus:border-[var(--accent-orange)] ${
                    !draft.fuelEfficiencyKmL
                      ? "border-[var(--amber)]"
                      : "border-[var(--border)]"
                  }`}
                />
              </label>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-orange)] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[var(--accent-orange-hover)] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {saving ? t("urlAnalyzer.saving") : t("urlAnalyzer.addAndCompare")}
              </span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-card-elevated)] disabled:opacity-60"
            >
              {t("urlAnalyzer.addOnly")}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setResult(null)}
              className="rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              {t("urlAnalyzer.close")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
