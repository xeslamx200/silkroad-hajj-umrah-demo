"use client";
import Image from "next/image";
import { useI18n } from "@/lib/i18n";
import credits from "@/data/photo-credits.json";

export default function CreditsPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-navy-900">{t("credits.title")}</h1>
      <p className="mt-2 text-ink-soft">{t("credits.sub")}</p>
      <div className="mt-8 divide-y divide-line rounded-xl border border-line bg-white">
        {credits.map((c) => (
          <div key={c.file} className="flex items-center gap-4 p-4">
            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md">
              <Image src={c.file} alt="" fill sizes="96px" className="object-cover" />
            </div>
            <div className="min-w-0 text-sm" dir="ltr">
              <p className="truncate font-medium">{c.title}</p>
              <p className="text-muted">
                {t("credits.author")}: {c.author} · {t("credits.license")}: {c.license}
              </p>
              <a href={c.source} target="_blank" rel="noreferrer" className="text-xs text-blue-brand hover:underline">
                {t("credits.source")}: Wikimedia Commons
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
