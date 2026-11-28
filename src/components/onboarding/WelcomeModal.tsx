"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Compass, Link2, Receipt, Sparkles, X } from "lucide-react";

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WelcomeModal({ isOpen, onClose }: WelcomeModalProps) {
  const t = useTranslations("welcome");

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle-hover)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-orange-border)] bg-[var(--accent-orange-light)] px-3 py-1 text-xs font-extrabold text-[var(--accent-orange)]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t("badge")}</span>
        </div>

        <h2
          id="welcome-modal-title"
          className="mt-3 pr-8 text-xl font-black tracking-tight text-[var(--text-main)] sm:text-2xl"
        >
          {t("title")}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {t("subtitle")}
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3.5">
            <Compass className="h-5 w-5 text-[var(--accent-orange)]" />
            <h3 className="mt-2 text-xs font-extrabold text-[var(--text-main)]">
              {t("step1Title")}
            </h3>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
              {t("step1Desc")}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-light)] bg-[var(--bg-subtle)] p-3.5">
            <Receipt className="h-5 w-5 text-[var(--emerald)]" />
            <h3 className="mt-2 text-xs font-extrabold text-[var(--text-main)]">
              {t("step2Title")}
            </h3>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
              {t("step2Desc")}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--accent-orange-border)] bg-[var(--accent-orange-light)] p-3.5">
            <Link2 className="h-5 w-5 text-[var(--accent-orange)]" />
            <h3 className="mt-2 text-xs font-extrabold text-[var(--text-main)]">
              {t("step3Title")}
            </h3>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
              {t("step3Desc")}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[var(--accent-orange)] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[var(--accent-orange-hover)] sm:w-auto"
          >
            {t("cta")}
          </button>
        </div>
      </div>
    </div>
  );
}
