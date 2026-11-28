"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Bike, ChevronDown, HelpCircle, Moon, Scale, Sun } from "lucide-react";
import { SUPPORTED_COUNTRIES, getCountryProfile } from "@/core/countries/registry";
import type { AppLocale, CountryCode } from "@/core/schemas/motorcycle";

interface NavbarProps {
  country: CountryCode;
  locale: AppLocale;
  compareCount: number;
  onChangeCountry: (country: CountryCode) => void;
  onOpenWelcome: () => void;
  onOpenCompare: () => void;
}

export function Navbar({
  country,
  locale,
  compareCount,
  onChangeCountry,
  onOpenWelcome,
  onOpenCompare,
}: NavbarProps) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();

  const [countryOpen, setCountryOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeProfile = getCountryProfile(country);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      const saved = localStorage.getItem("comparabike-theme");
      const resolved =
        saved === "dark" || saved === "light"
          ? saved
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
      document.documentElement.dataset.theme = resolved;
      setTheme(resolved);
    } catch {
      const current =
        document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      setTheme(current);
    }
  }, [locale]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCountryOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setCountryOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("comparabike-theme", next);
    } catch {
      // ignore storage failure
    }
  }

  function switchLocale(nextLocale: AppLocale) {
    if (nextLocale === locale) return;
    const segments = pathname.split("/").filter(Boolean);
    if (segments[0] === "es" || segments[0] === "en") {
      segments[0] = nextLocale;
    } else {
      segments.unshift(nextLocale);
    }
    const search = typeof window !== "undefined" ? window.location.search : "";
    router.push(`/${segments.join("/")}${search}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-glass)] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-orange)] text-white shadow-sm">
            <Bike className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-base font-black tracking-tight text-[var(--text-main)] sm:text-lg">
                {t("brand.name")}
              </span>
              <span className="rounded-md bg-[var(--accent-orange-light)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[var(--accent-orange)]">
                v2
              </span>
            </div>
            <p className="hidden truncate text-[11px] font-medium text-[var(--text-muted)] lg:block">
              {t("brand.tagline")}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Country Flag Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setCountryOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={countryOpen}
              aria-label={t("nav.countryLabel")}
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-subtle)]"
            >
              <span className="text-base leading-none">{activeProfile.flag}</span>
              <span>{activeProfile.code}</span>
              <span className="hidden text-[11px] font-semibold text-[var(--text-muted)] sm:inline">
                · {activeProfile.defaultCurrency}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>

            {countryOpen && (
              <div
                role="listbox"
                aria-label={t("nav.countryLabel")}
                className="absolute right-0 mt-2 w-52 rounded-2xl border border-[var(--border)] bg-[var(--bg-card-elevated)] p-1.5 shadow-lg"
              >
                {SUPPORTED_COUNTRIES.map((item) => {
                  const selected = item.code === country;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChangeCountry(item.code);
                        setCountryOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                        selected
                          ? "bg-[var(--accent-orange-light)] text-[var(--accent-orange)]"
                          : "text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-base leading-none">{item.flag}</span>
                        <span>{t(`countries.${item.code}`)}</span>
                      </span>
                      <span className="text-[11px] font-bold opacity-80">
                        {item.defaultCurrency}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Language Switcher */}
          <div
            className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-0.5 text-[11px] font-bold"
            role="group"
            aria-label={t("nav.languageLabel")}
          >
            {(["es", "en"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => switchLocale(loc)}
                className={`rounded-lg px-2 py-1 uppercase transition ${
                  locale === loc
                    ? "bg-[var(--accent-orange)] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("nav.toggleLight") : t("nav.toggleDark")}
            title={theme === "dark" ? t("nav.toggleLight") : t("nav.toggleDark")}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-[var(--amber)]" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Help / Welcome Modal Trigger */}
          <button
            type="button"
            onClick={onOpenWelcome}
            aria-label={t("nav.helpButton")}
            title={t("nav.helpButton")}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)]"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* Compare Button */}
          <button
            type="button"
            onClick={onOpenCompare}
            className="flex items-center gap-1.5 rounded-xl bg-[var(--text-main)] px-2.5 py-1.5 text-xs font-bold text-[var(--bg-main)] transition hover:opacity-90 sm:px-3"
          >
            <Scale className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("nav.compareButton")}</span>
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-orange)] px-1 text-[10px] font-black text-white">
              {compareCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
