import { getTranslations } from "next-intl/server";
import { SUPPORTED_COUNTRIES } from "@/core/countries/registry";

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[var(--text-main)]">
            {t("brand.name")} <span className="text-sm font-bold text-[var(--accent-orange)]">v2</span>
          </h1>
          <p className="text-sm text-[var(--text-muted)]">{t("brand.tagline")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUPPORTED_COUNTRIES.map((c) => (
            <span
              key={c.code}
              className="rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]"
            >
              {c.flag} {c.code} · {c.defaultCurrency}
            </span>
          ))}
        </div>
      </header>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
        <h2 className="text-xl font-extrabold text-[var(--text-main)]">{t("onboarding.title")}</h2>
        <p className="text-sm text-[var(--text-secondary)]">{t("onboarding.subtitle")}</p>

        <div className="grid gap-3 md:grid-cols-3 text-xs font-semibold text-[var(--text-secondary)]">
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3">{t("onboarding.step1")}</div>
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3">{t("onboarding.step2")}</div>
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3">{t("onboarding.step3")}</div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <input
            type="url"
            placeholder={t("urlAnalyzer.placeholder")}
            className="flex-1 rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-orange)]"
            readOnly
          />
          <button
            type="button"
            className="rounded-xl bg-[var(--accent-orange)] px-5 py-2.5 text-sm font-bold text-white"
          >
            {t("urlAnalyzer.button")}
          </button>
        </div>
      </section>
    </main>
  );
}
