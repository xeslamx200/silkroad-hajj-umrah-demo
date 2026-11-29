"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, GitCompareArrows, Minus, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { Button } from "@/components/ui/button";
import { EmptyState, Stars } from "@/components/ui/misc";
import { Select } from "@/components/ui/form";
import { computePackageView, useViewData } from "@/components/site/package-card";
import { usePublicPackages } from "@/components/site/sections";
import type { TravelPackage } from "@/lib/types";

export default function ComparePage() {
  const { t, tx } = useI18n();
  const ids = usePrefs((s) => s.compare);
  const toggle = usePrefs((s) => s.toggleCompare);
  const clear = usePrefs((s) => s.clearCompare);
  const all = useData((s) => s.packages);
  const pkgs = ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as TravelPackage[];
  const candidates = usePublicPackages().filter((p) => !ids.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">{t("compare.title")}</h1>
          <p className="mt-2 text-ink-soft">{t("compare.sub")}</p>
        </div>
        <div className="flex gap-2">
          {pkgs.length < 3 && candidates.length > 0 && (
            <Select value="" onChange={(e) => e.target.value && toggle(e.target.value)} className="w-64" aria-label={t("compare.add")}>
              <option value="">+ {t("compare.add")}</option>
              {candidates.map((p) => <option key={p.id} value={p.id}>{tx(p.name)}</option>)}
            </Select>
          )}
          {pkgs.length > 0 && <Button variant="ghost" onClick={clear}>{t("compare.clear")}</Button>}
        </div>
      </div>

      {pkgs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong">
          <EmptyState
            icon={GitCompareArrows}
            title={t("compare.empty")}
            description={t("compare.emptyHint")}
            action={<Button asChild><Link href="/umrah">{t("compare.browse")}</Link></Button>}
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[760px] table-fixed text-sm">
            <colgroup>
              <col className="w-48" />
              {pkgs.map((p) => <col key={p.id} />)}
            </colgroup>
            <tbody>
              <CompareRows pkgs={pkgs} onRemove={(id) => toggle(id)} />
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Row({ label, cells }: { label: React.ReactNode; cells: React.ReactNode[] }) {
  return (
    <tr className="border-b border-line/70 last:border-0">
      <th scope="row" className="bg-canvas/60 px-4 py-3 text-start align-top text-xs font-semibold text-muted">{label}</th>
      {cells.map((c, i) => <td key={i} className="px-4 py-3 align-top">{c}</td>)}
    </tr>
  );
}

function CompareRows({ pkgs, onRemove }: { pkgs: TravelPackage[]; onRemove: (id: string) => void }) {
  const { t, td, tx, fmt } = useI18n();
  const data = useViewData();
  const views = pkgs.map((p) => ({ p, v: computePackageView(data, p) }));
  const services = [...new Set(pkgs.flatMap((p) => p.included))];
  return (
    <>
      <tr className="border-b border-line">
        <th className="bg-canvas/60" />
        {views.map(({ p }) => (
          <td key={p.id} className="p-4 align-top">
            <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
              <Image src={p.image} alt="" fill sizes="300px" className="object-cover" unoptimized={p.image.startsWith("data:")} />
              <button type="button" onClick={() => onRemove(p.id)} className="absolute end-2 top-2 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink hover:bg-white" aria-label={t("common.remove")}>
                <X className="size-4" />
              </button>
            </div>
            <Link href={`/packages/${p.id}`} className="mt-3 block font-semibold leading-snug text-ink hover:text-blue-brand">{tx(p.name)}</Link>
          </td>
        ))}
      </tr>
      <Row label={t("common.category")} cells={views.map(({ p }) => `${td(`enums.packageCategory.${p.category}`)} · ${td(`enums.tier.${p.tier}`)}`)} />
      <Row label={t("compare.price")} cells={views.map(({ p, v }) => (
        <div key={p.id}>
          <p className="text-lg font-bold text-navy-900 tabular">{fmt.money(v.from)}</p>
          <p className="text-xs text-muted">{td("enums.roomType.double")}: {fmt.money(p.prices.double)}</p>
        </div>
      ))} />
      <Row label={t("details.duration")} cells={views.map(({ p }) => t("details.durationValue", { days: fmt.number(p.durationDays), nights: fmt.number(p.makkahNights + p.madinahNights) }))} />
      <Row label={t("compare.nextDeparture")} cells={views.map(({ v }) => (v.next ? fmt.date(v.next.date) : "—"))} />
      <Row label={t("details.seatsLeft")} cells={views.map(({ v }) => fmt.number(v.seatsLeft))} />
      <Row label={t("details.makkahHotel")} cells={views.map(({ p, v }) => v.mk && (
        <div key={p.id}><p className="font-medium">{tx(v.mk.name)}</p><Stars n={v.mk.stars} /><p className="text-xs text-muted">{t("common.meters", { n: fmt.number(v.mk.distanceM) })} {t("common.fromHaram")}</p></div>
      ))} />
      <Row label={t("details.madinahHotel")} cells={views.map(({ p, v }) => v.md && (
        <div key={p.id}><p className="font-medium">{tx(v.md.name)}</p><Stars n={v.md.stars} /><p className="text-xs text-muted">{t("common.meters", { n: fmt.number(v.md.distanceM) })} {t("common.fromHaram")}</p></div>
      ))} />
      <Row label={t("details.airline")} cells={views.map(({ p }) => p.airline)} />
      {services.map((s) => (
        <Row key={s} label={td(`services.${s}`)} cells={views.map(({ p }) => p.included.includes(s) ? <Check key={p.id} className="size-4 text-ok" aria-label={t("common.yes")} /> : <Minus key={p.id} className="size-4 text-muted" aria-label={t("common.no")} />)} />
      ))}
      <tr>
        <th className="bg-canvas/60" />
        {views.map(({ p, v }) => (
          <td key={p.id} className="p-4">
            {v.status === "fully_booked" ? (
              <Button disabled className="w-full">{t("listing.fullyBooked")}</Button>
            ) : (
              <Button asChild className="w-full"><Link href={`/book/${p.id}`}>{t("listing.bookNow")}</Link></Button>
            )}
          </td>
        ))}
      </tr>
    </>
  );
}
