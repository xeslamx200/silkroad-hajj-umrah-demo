"use client";
import { Languages } from "lucide-react";
import { usePrefs } from "@/lib/prefs";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LangSwitch({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  const { t, locale } = useI18n();
  const setLocale = usePrefs((s) => s.setLocale);
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
      className={cn(
        "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors",
        tone === "dark" ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-ink-soft hover:bg-subtle hover:text-ink",
        className
      )}
      aria-label={t("common.language")}
      lang={locale === "ar" ? "en" : "ar"}
    >
      <Languages className="size-4" />
      {t("common.switchLang")}
    </button>
  );
}
