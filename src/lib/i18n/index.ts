"use client";
import { useCallback, useMemo } from "react";
import { common } from "./dict-common";
import { site } from "./dict-site";
import { admin } from "./dict-admin";
import { portal } from "./dict-portal";
import { lookup, interpolate, type Paths, type Tree } from "./core";
import { usePrefs } from "../prefs";
import { useData } from "../store";
import type { L10n, Locale } from "../types";
import { parseDate } from "../utils";

export const dict = { ...common, ...site, ...admin, ...portal } as const;
export type TKey = Paths<typeof dict>;
export type TParams = Record<string, string | number>;

export function translate(locale: Locale, key: string, params?: TParams) {
  const pair = lookup(dict as unknown as Tree, key);
  if (!pair) {
    if (process.env.NODE_ENV !== "production") console.warn("[i18n] missing key", key);
    return key;
  }
  return interpolate(pair[locale === "ar" ? 0 : 1], params);
}

export function useI18n() {
  const locale = usePrefs((s) => s.locale);
  const currency = useData((s) => s.settings?.currency ?? "EGP");
  const arabicDigits = useData((s) => s.settings?.arabicDigits ?? false);

  const t = useCallback((key: TKey, params?: TParams) => translate(locale, key, params), [locale]);
  /** Translate a dynamic key (e.g. built from an enum value) */
  const td = useCallback((key: string, params?: TParams) => translate(locale, key, params), [locale]);

  const fmt = useMemo(() => {
    const tag = locale === "ar" ? (arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB";
    const nf = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
    const nf1 = new Intl.NumberFormat(tag, { maximumFractionDigits: 1 });
    let cf: Intl.NumberFormat;
    try {
      cf = new Intl.NumberFormat(tag, { style: "currency", currency, maximumFractionDigits: 0 });
    } catch {
      cf = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
    }
    const compact = new Intl.NumberFormat(tag, { notation: "compact", maximumFractionDigits: 1 });
    const df = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric" });
    const dfLong = new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const dfShort = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" });
    const mf = new Intl.DateTimeFormat(tag, { month: "short", year: "2-digit" });
    const mfLong = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric" });
    const dtf = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const tf = new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit" });
    const hijri = new Intl.DateTimeFormat(locale === "ar" ? (arabicDigits ? "ar-SA-u-ca-islamic-umalqura" : "ar-SA-u-ca-islamic-umalqura-nu-latn") : "en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" });
    const rtf = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
    const toDate = (v: string | Date) => (typeof v === "string" ? parseDate(v) : v);
    return {
      number: (n: number) => nf.format(n),
      decimal: (n: number) => nf1.format(n),
      money: (n: number) => cf.format(n),
      moneyCompact: (n: number) => `${compact.format(n)} ${currencyLabel(currency, locale)}`,
      compact: (n: number) => compact.format(n),
      percent: (n: number) => `${nf1.format(n)}%`,
      date: (v: string | Date) => df.format(toDate(v)),
      dateLong: (v: string | Date) => dfLong.format(toDate(v)),
      dateShort: (v: string | Date) => dfShort.format(toDate(v)),
      month: (ym: string) => mf.format(parseDate(`${ym}-01`)),
      monthLong: (ym: string) => mfLong.format(parseDate(`${ym}-01`)),
      dateTime: (v: string | Date) => dtf.format(toDate(v)),
      time: (v: string | Date) => tf.format(toDate(v)),
      hijri: (v: string | Date) => hijri.format(toDate(v)),
      relative: (v: string | Date) => {
        const diff = (toDate(v).getTime() - Date.now()) / 1000;
        const abs = Math.abs(diff);
        if (abs < 60) return rtf.format(Math.round(diff), "second");
        if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
        if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
        if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
        return df.format(toDate(v));
      },
    };
  }, [locale, currency, arabicDigits]);

  const tx = useCallback((v: L10n | undefined) => (v ? v[locale] || v.en || v.ar : ""), [locale]);
  const nm = useCallback(
    (v: { nameAr?: string; nameEn?: string } | undefined) => (v ? (locale === "ar" ? v.nameAr || v.nameEn : v.nameEn || v.nameAr) ?? "" : ""),
    [locale]
  );

  return { locale, dir: locale === "ar" ? ("rtl" as const) : ("ltr" as const), t, td, tx, nm, fmt, currency };
}

export function currencyLabel(currency: string, locale: Locale) {
  if (currency === "EGP") return locale === "ar" ? "ج.م" : "EGP";
  if (currency === "SAR") return locale === "ar" ? "ر.س" : "SAR";
  if (currency === "USD") return locale === "ar" ? "دولار" : "USD";
  return currency;
}

export type I18n = ReturnType<typeof useI18n>;
