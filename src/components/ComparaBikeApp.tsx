"use client";

import { useEffect, useMemo, useState } from "react";
import type { CatalogMotorcycle, EnrichedMotorcycle } from "@/core/catalog/types";
import { getCountryProfile } from "@/core/countries/registry";
import { convertCurrency } from "@/core/currency/converter";
import { evaluateErgonomics } from "@/core/ergonomics/calculator";
import { calculateRecommendationScore } from "@/core/recommendation/scorer";
import {
  CountryCodeSchema,
  ExperienceLevelSchema,
  RidingUseSchema,
  type AppLocale,
  type CountryCode,
  type RiderProfile,
} from "@/core/schemas/motorcycle";
import { Navbar } from "./layout/Navbar";
import { WelcomeModal } from "./onboarding/WelcomeModal";
import { ProfileBar } from "./profile/ProfileBar";
import { UrlAnalyzerBar } from "./url-analyzer/UrlAnalyzerBar";
import {
  FilterControls,
  type QuickFilterKey,
  type SortKey,
} from "./catalog/FilterControls";
import { MotorcycleGrid } from "./catalog/MotorcycleGrid";
import { MotorcycleTable } from "./catalog/MotorcycleTable";
import { DetailModal } from "./details/DetailModal";
import { CompareDock } from "./compare/CompareDock";
import { CompareModal } from "./compare/CompareModal";

interface ComparaBikeAppProps {
  locale: AppLocale;
  initialCountry: CountryCode;
  initialItems: CatalogMotorcycle[];
}

const DEFAULT_HEIGHT_CM = 170;
const WELCOME_STORAGE_KEY = "comparabike-welcome-seen";
const PROFILE_STORAGE_KEY = "comparabike-profile-v2";

function buildDefaultProfile(country: CountryCode): RiderProfile {
  return {
    heightCm: DEFAULT_HEIGHT_CM,
    inseamMm: undefined,
    ridingUse: "city",
    experienceLevel: "beginner",
    maxBudgetLocal: undefined,
    monthlyKm: 900,
    country,
  };
}

export function ComparaBikeApp({
  locale,
  initialCountry,
  initialItems,
}: ComparaBikeAppProps) {
  const [profile, setProfile] = useState<RiderProfile>(() =>
    buildDefaultProfile(initialCountry)
  );
  const [hydratedProfile, setHydratedProfile] = useState(false);

  const [catalogByCountry, setCatalogByCountry] = useState<CatalogMotorcycle[]>(
    initialItems
  );
  const [loadingCountry, setLoadingCountry] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("match");
  const [activeFilter, setActiveFilter] = useState<QuickFilterKey>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Bandeja comparativa vacía por defecto (sin preselección)
  const [comparedIds, setComparedIds] = useState<Array<string | number>>([]);
  const [selectedDetailId, setSelectedDetailId] = useState<string | number | null>(
    null
  );
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  // Hidratar modal de bienvenida + perfil desde URL o localStorage (solo en cliente)
  useEffect(() => {
    try {
      if (!localStorage.getItem(WELCOME_STORAGE_KEY)) {
        setWelcomeOpen(true);
      }

      const params = new URLSearchParams(window.location.search);
      const savedRaw = localStorage.getItem(PROFILE_STORAGE_KEY);
      const saved = savedRaw ? JSON.parse(savedRaw) : {};

      const urlCountry = params.get("country");
      const nextCountry = CountryCodeSchema.catch(initialCountry).parse(
        urlCountry ?? saved.country ?? initialCountry
      );

      const heightParam = Number(params.get("heightCm") ?? saved.heightCm);
      const inseamParam = Number(params.get("inseamMm") ?? saved.inseamMm);
      const budgetParam = Number(params.get("maxBudget") ?? saved.maxBudgetLocal);
      const monthlyParam = Number(params.get("monthlyKm") ?? saved.monthlyKm);

      const nextProfile: RiderProfile = {
        country: nextCountry,
        heightCm:
          Number.isFinite(heightParam) && heightParam >= 145 && heightParam <= 205
            ? heightParam
            : DEFAULT_HEIGHT_CM,
        inseamMm:
          Number.isFinite(inseamParam) && inseamParam >= 550 && inseamParam <= 1050
            ? inseamParam
            : undefined,
        ridingUse: RidingUseSchema.catch("city").parse(
          params.get("use") ?? saved.ridingUse
        ),
        experienceLevel: ExperienceLevelSchema.catch("beginner").parse(
          params.get("exp") ?? saved.experienceLevel
        ),
        maxBudgetLocal:
          Number.isFinite(budgetParam) && budgetParam > 0 ? budgetParam : undefined,
        monthlyKm:
          Number.isFinite(monthlyParam) && monthlyParam >= 50 && monthlyParam <= 10000
            ? monthlyParam
            : 900,
      };
      setProfile(nextProfile);

      if (nextCountry !== initialCountry) {
        setLoadingCountry(true);
        fetch(`/api/motorcycles?country=${encodeURIComponent(nextCountry)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.items) setCatalogByCountry(data.items);
          })
          .finally(() => setLoadingCountry(false));
      }
    } catch {
      // mantener defaults
    } finally {
      setHydratedProfile(true);
    }
  }, [initialCountry]);

  // Refetch del catálogo cuando cambia el país respecto al país SSR inicial
  useEffect(() => {
    if (!hydratedProfile) return;

    const params = new URLSearchParams();
    params.set("country", profile.country);
    params.set("heightCm", String(profile.heightCm));
    if (profile.inseamMm) params.set("inseamMm", String(profile.inseamMm));
    params.set("use", profile.ridingUse);
    params.set("exp", profile.experienceLevel);
    params.set("monthlyKm", String(profile.monthlyKm));
    if (profile.maxBudgetLocal) params.set("maxBudget", String(profile.maxBudgetLocal));

    window.history.replaceState(null, "", `?${params.toString()}`);

    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile, hydratedProfile]);

  async function handleCountryChange(nextCountry: CountryCode) {
    if (nextCountry === profile.country) return;

    setProfile((prev) => ({
      ...prev,
      country: nextCountry,
      maxBudgetLocal: undefined,
    }));
    setActiveFilter("all");
    setComparedIds([]);
    setSelectedDetailId(null);
    setLoadingCountry(true);

    try {
      const res = await fetch(
        `/api/motorcycles?country=${encodeURIComponent(nextCountry)}`
      );
      if (res.ok) {
        const data = await res.json();
        setCatalogByCountry(data.items ?? []);
      }
    } finally {
      setLoadingCountry(false);
    }
  }

  function handleCloseWelcome() {
    setWelcomeOpen(false);
    try {
      localStorage.setItem(WELCOME_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
  }

  const countryProfile = getCountryProfile(profile.country);

  const enrichedCatalog: EnrichedMotorcycle[] = useMemo(() => {
    return catalogByCountry.map((moto) => {
      const ergonomics = evaluateErgonomics({
        heightCm: profile.heightCm,
        inseamMm: profile.inseamMm,
        seatHeightMm: moto.seatHeightMm,
        weightKg: moto.weightKg,
        category: moto.category,
        experienceLevel: profile.experienceLevel,
      });

      const basePriceLocal = convertCurrency(
        moto.listing.basePrice,
        moto.listing.currency,
        countryProfile.defaultCurrency
      );

      const costs = countryProfile.calculateOnRoadCosts({
        basePriceLocal,
        displacementCc: moto.displacementCc,
        fuelEfficiencyKmL: moto.fuelEfficiencyKmL ?? 32,
        monthlyKm: profile.monthlyKm,
      });

      const recommendation = calculateRecommendationScore({
        ergonomics,
        ridingUse: profile.ridingUse,
        category: moto.category,
        displacementCc: moto.displacementCc,
        powerHp: moto.powerHp,
        weightKg: moto.weightKg,
        hasAbs: moto.hasAbs,
        hasCbs: moto.hasCbs,
        fuelEfficiencyKmL: moto.fuelEfficiencyKmL,
        totalOnRoadLocal: costs.totalOnRoad,
        maxBudgetLocal: profile.maxBudgetLocal,
      });

      return {
        ...moto,
        costs,
        ergonomics,
        recommendation,
      };
    });
  }, [catalogByCountry, profile, countryProfile]);

  const hasTaxExemptBikes = useMemo(
    () => enrichedCatalog.some((m) => m.costs.annualTaxExempt),
    [enrichedCatalog]
  );

  const filteredAndSorted = useMemo(() => {
    let list = [...enrichedCatalog];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (m) =>
          m.model.toLowerCase().includes(q) ||
          m.brand.toLowerCase().includes(q) ||
          m.categoryLabel.toLowerCase().includes(q)
      );
    }

    if (activeFilter === "flat_foot") {
      list = list.filter((m) => m.ergonomics.tier === "flat_foot");
    } else if (activeFilter === "comfortable") {
      list = list.filter(
        (m) =>
          m.ergonomics.tier === "flat_foot" ||
          m.ergonomics.tier === "ball_of_foot"
      );
    } else if (activeFilter === "in_budget" && profile.maxBudgetLocal) {
      list = list.filter(
        (m) => m.costs.totalOnRoad <= (profile.maxBudgetLocal ?? Infinity)
      );
    } else if (activeFilter === "abs_cbs") {
      list = list.filter((m) => m.hasAbs || m.hasCbs);
    } else if (activeFilter === "fuel_saver") {
      list = list.filter((m) => (m.fuelEfficiencyKmL ?? 0) >= 38);
    } else if (activeFilter === "tax_exempt") {
      list = list.filter((m) => m.costs.annualTaxExempt);
    }

    list.sort((a, b) => {
      if (sortBy === "match") {
        return (
          b.recommendation.totalPercent - a.recommendation.totalPercent ||
          a.costs.totalOnRoad - b.costs.totalOnRoad
        );
      }
      if (sortBy === "ergonomics") {
        return (
          b.ergonomics.score - a.ergonomics.score ||
          (a.seatHeightMm ?? 999) - (b.seatHeightMm ?? 999)
        );
      }
      if (sortBy === "price_asc") {
        return a.costs.totalOnRoad - b.costs.totalOnRoad;
      }
      if (sortBy === "fuel_desc") {
        return (b.fuelEfficiencyKmL ?? 0) - (a.fuelEfficiencyKmL ?? 0);
      }
      if (sortBy === "seat_asc") {
        return (a.seatHeightMm ?? 999) - (b.seatHeightMm ?? 999);
      }
      return a.displacementCc - b.displacementCc;
    });

    return list;
  }, [enrichedCatalog, searchQuery, activeFilter, sortBy, profile.maxBudgetLocal]);

  const comparedSet = useMemo(() => new Set(comparedIds), [comparedIds]);
  const comparedBikes = useMemo(
    () => enrichedCatalog.filter((m) => comparedSet.has(m.id)),
    [enrichedCatalog, comparedSet]
  );

  const selectedDetail = useMemo(
    () => enrichedCatalog.find((m) => m.id === selectedDetailId) ?? null,
    [enrichedCatalog, selectedDetailId]
  );

  function toggleCompare(moto: CatalogMotorcycle) {
    setComparedIds((prev) => {
      if (prev.includes(moto.id)) {
        return prev.filter((id) => id !== moto.id);
      }
      if (prev.length >= 4) return prev;
      return [...prev, moto.id];
    });
  }

  function handleIntegrateUrlBike(
    savedBike: CatalogMotorcycle,
    alsoCompare: boolean
  ) {
    setCatalogByCountry((prev) => {
      const exists = prev.some(
        (m) => m.id === savedBike.id || m.slug === savedBike.slug
      );
      if (exists) {
        return prev.map((m) =>
          m.id === savedBike.id || m.slug === savedBike.slug ? savedBike : m
        );
      }
      return [savedBike, ...prev];
    });
    if (alsoCompare) {
      setComparedIds((prev) =>
        prev.length < 4 && !prev.includes(savedBike.id)
          ? [...prev, savedBike.id]
          : prev
      );
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <Navbar
        country={profile.country}
        locale={locale}
        compareCount={comparedBikes.length}
        onChangeCountry={handleCountryChange}
        onOpenWelcome={() => setWelcomeOpen(true)}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:space-y-5 sm:px-6">
        <ProfileBar
          profile={profile}
          onChange={setProfile}
          onReset={() => setProfile(buildDefaultProfile(profile.country))}
        />

        <UrlAnalyzerBar
          profile={profile}
          onIntegrateBike={handleIntegrateUrlBike}
        />

        <FilterControls
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          totalCount={enrichedCatalog.length}
          filteredCount={filteredAndSorted.length}
          hasTaxExemptBikes={hasTaxExemptBikes}
          hasBudgetSet={Boolean(profile.maxBudgetLocal)}
        />

        {loadingCountry ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]"
              />
            ))}
          </div>
        ) : viewMode === "grid" || filteredAndSorted.length === 0 ? (
          <MotorcycleGrid
            items={filteredAndSorted}
            baseCount={enrichedCatalog.length}
            countryProfile={countryProfile}
            monthlyKm={profile.monthlyKm}
            comparedIds={comparedSet}
            compareFull={comparedIds.length >= 4}
            onSelectDetail={(m) => setSelectedDetailId(m.id)}
            onToggleCompare={toggleCompare}
            onSwitchCountry={handleCountryChange}
            onClearFilters={() => {
              setSearchQuery("");
              setActiveFilter("all");
            }}
          />
        ) : (
          <MotorcycleTable
            items={filteredAndSorted}
            countryProfile={countryProfile}
            comparedIds={comparedSet}
            compareFull={comparedIds.length >= 4}
            onSelectDetail={(m) => setSelectedDetailId(m.id)}
            onToggleCompare={toggleCompare}
          />
        )}
      </main>

      <WelcomeModal isOpen={welcomeOpen} onClose={handleCloseWelcome} />

      <DetailModal
        moto={selectedDetail}
        countryProfile={countryProfile}
        monthlyKm={profile.monthlyKm}
        isCompared={selectedDetail ? comparedSet.has(selectedDetail.id) : false}
        compareFull={comparedIds.length >= 4}
        onClose={() => setSelectedDetailId(null)}
        onToggleCompare={toggleCompare}
      />

      <CompareDock
        bikes={comparedBikes}
        onRemove={(id) =>
          setComparedIds((prev) => prev.filter((item) => item !== id))
        }
        onClear={() => setComparedIds([])}
        onOpen={() => setCompareModalOpen(true)}
      />

      <CompareModal
        isOpen={compareModalOpen}
        bikes={comparedBikes}
        countryProfile={countryProfile}
        onClose={() => setCompareModalOpen(false)}
        onRemove={(id) =>
          setComparedIds((prev) => prev.filter((item) => item !== id))
        }
      />
    </div>
  );
}
