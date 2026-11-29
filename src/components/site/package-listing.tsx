"use client";
import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, PackageSearch, GitCompareArrows } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { departureSeats, minPrice, upcomingDepartures } from "@/lib/business";
import type { PackageCategory, PackageTier, PackageType } from "@/lib/types";
import { Field, Input, Select, Checkbox } from "../ui/form";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/misc";
import { PackageCard } from "./package-card";
import { usePublicPackages } from "./sections";
import { PHOTOS } from "@/lib/seed-content";
import { cn } from "@/lib/utils";

type Sort = "recommended" | "priceAsc" | "priceDesc" | "dateAsc" | "durationAsc";

export function PackageListing({ type }: { type: PackageType }) {
  return (
    <React.Suspense fallback={null}>
      <Listing type={type} />
    </React.Suspense>
  );
}

function Listing({ type }: { type: PackageType }) {
  const { t, td, fmt } = useI18n();
  const params = useSearchParams();
  const packages = usePublicPackages(type);
  const hotels = useData((s) => s.hotels);
  const bookings = useData((s) => s.bookings);
  const travelers = useData((s) => s.travelers);
  const compare = usePrefs((s) => s.compare);

  const [q, setQ] = React.useState("");
  const [category, setCategory] = React.useState<PackageCategory | "">((params.get("category") as PackageCategory) ?? "");
  const [tier, setTier] = React.useState<PackageTier | "">("");
  const [month, setMonth] = React.useState(params.get("month") ?? "");
  const [duration, setDuration] = React.useState<"" | "short" | "mid" | "long">("");
  const [stars, setStars] = React.useState(0);
  const [maxPrice, setMaxPrice] = React.useState("");
  const [minPriceF, setMinPriceF] = React.useState("");
  const [seatsNeeded, setSeatsNeeded] = React.useState(Number(params.get("seats") ?? 1));
  const [onlyAvailable, setOnlyAvailable] = React.useState(params.has("seats"));
  const [sort, setSort] = React.useState<Sort>("recommended");
  const [showFilters, setShowFilters] = React.useState(false);

  const months = React.useMemo(() => {
    const s = new Set<string>();
    for (const p of packages) for (const d of upcomingDepartures(p)) s.add(d.date.slice(0, 7));
    return [...s].sort();
  }, [packages]);

  const results = React.useMemo(() => {
    const d = { bookings, travelers };
    const list = packages.filter((p) => {
      const mk = hotels.find((h) => h.id === p.makkahHotelId);
      const md = hotels.find((h) => h.id === p.madinahHotelId);
      if (q.trim()) {
        const hay = [p.name.ar, p.name.en, mk?.name.ar, mk?.name.en, md?.name.ar, md?.name.en, p.airline].join(" ").toLowerCase();
        if (!hay.includes(q.trim().toLowerCase())) return false;
      }
      if (category && p.category !== category) return false;
      if (tier && p.tier !== tier) return false;
      const deps = upcomingDepartures(p).filter((x) => !month || x.date.startsWith(month));
      if (deps.length === 0) return false;
      if (duration === "short" && p.durationDays > 10) return false;
      if (duration === "mid" && (p.durationDays <= 10 || p.durationDays > 15)) return false;
      if (duration === "long" && p.durationDays <= 15) return false;
      if (stars && Math.min(mk?.stars ?? 0, md?.stars ?? 0) < stars) return false;
      const price = minPrice(p);
      if (maxPrice && price > Number(maxPrice)) return false;
      if (minPriceF && price < Number(minPriceF)) return false;
      if (onlyAvailable && !deps.some((x) => departureSeats(d, p, x.date).available >= seatsNeeded)) return false;
      return true;
    });
    const nextDate = (id: string) => upcomingDepartures(packages.find((p) => p.id === id)!)[0]?.date ?? "9999";
    return list.sort((a, b) => {
      switch (sort) {
        case "priceAsc": return minPrice(a) - minPrice(b);
        case "priceDesc": return minPrice(b) - minPrice(a);
        case "dateAsc": return nextDate(a.id).localeCompare(nextDate(b.id));
        case "durationAsc": return a.durationDays - b.durationDays;
        default: return Number(b.featured) - Number(a.featured) || nextDate(a.id).localeCompare(nextDate(b.id));
      }
    });
  }, [packages, hotels, bookings, travelers, q, category, tier, month, duration, stars, maxPrice, minPriceF, onlyAvailable, seatsNeeded, sort]);

  const clear = () => {
    setQ(""); setCategory(""); setTier(""); setMonth(""); setDuration(""); setStars(0); setMaxPrice(""); setMinPriceF(""); setOnlyAvailable(false); setSeatsNeeded(1);
  };

  const filters = (
    <div className="space-y-4">
      {type === "umrah" && (
        <Field label={t("listing.category")}>
          <Select value={category} onChange={(e) => setCategory(e.target.value as PackageCategory | "")}>
            <option value="">{t("common.all")}</option>
            <option value="regular_umrah">{t("enums.packageCategory.regular_umrah")}</option>
            <option value="ramadan_umrah">{t("enums.packageCategory.ramadan_umrah")}</option>
          </Select>
        </Field>
      )}
      <Field label={t("listing.tier")}>
        <div className="flex flex-wrap gap-1.5">
          {(["", "economy", "premium", "vip"] as const).map((x) => (
            <button
              key={x || "all"}
              type="button"
              onClick={() => setTier(x)}
              className={cn(
                "h-8 cursor-pointer rounded-full border px-3 text-[13px] font-medium transition-colors",
                tier === x ? "border-navy-900 bg-navy-900 text-white" : "border-line text-ink-soft hover:border-line-strong"
              )}
            >
              {x ? td(`enums.tier.${x}`) : t("common.all")}
            </button>
          ))}
        </div>
      </Field>
      <Field label={t("listing.departureMonth")}>
        <Select value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">{t("hero.anyMonth")}</option>
          {months.map((m) => <option key={m} value={m}>{fmt.monthLong(m)}</option>)}
        </Select>
      </Field>
      <Field label={t("listing.priceRange")}>
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" inputMode="numeric" min={0} placeholder={t("common.min")} value={minPriceF} onChange={(e) => setMinPriceF(e.target.value)} />
          <Input type="number" inputMode="numeric" min={0} placeholder={t("common.max")} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
        </div>
      </Field>
      <Field label={t("listing.duration")}>
        <Select value={duration} onChange={(e) => setDuration(e.target.value as typeof duration)}>
          <option value="">{t("listing.durationAny")}</option>
          <option value="short">{t("listing.durationShort")}</option>
          <option value="mid">{t("listing.durationMid")}</option>
          <option value="long">{t("listing.durationLong")}</option>
        </Select>
      </Field>
      <Field label={t("listing.hotelStars")}>
        <Select value={stars} onChange={(e) => setStars(Number(e.target.value))}>
          <option value={0}>{t("listing.anyStars")}</option>
          {[3, 4, 5].map((n) => <option key={n} value={n}>{t("listing.starsPlus", { n })}</option>)}
        </Select>
      </Field>
      <div className="space-y-2 rounded-lg bg-canvas p-3">
        <Checkbox checked={onlyAvailable} onChange={setOnlyAvailable} label={t("listing.onlyAvailable")} />
        {onlyAvailable && (
          <Field label={t("listing.travelersNeeded")}>
            <Select value={seatsNeeded} onChange={(e) => setSeatsNeeded(Number(e.target.value))}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{fmt.number(n)}</option>)}
            </Select>
          </Field>
        )}
      </div>
      <Button variant="ghost" size="sm" onClick={clear} className="w-full">{t("common.clearFilters")}</Button>
    </div>
  );

  return (
    <>
      <section className="relative isolate overflow-hidden bg-navy-900">
        <Image src={type === "hajj" ? PHOTOS.kaabaHajj : PHOTOS.haramWide} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-900 via-navy-900/60 to-navy-900/30" />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
          <p className="text-[13px] font-medium text-sky-brand">
            <Link href="/" className="hover:underline">{t("nav.home")}</Link> / {type === "hajj" ? t("nav.hajj") : t("nav.umrah")}
          </p>
          <h1 className="mt-3 text-3xl font-bold text-white md:text-4xl">{type === "hajj" ? t("listing.hajjTitle") : t("listing.umrahTitle")}</h1>
          <p className="mt-3 max-w-2xl text-white/75">{type === "hajj" ? t("listing.hajjSub") : t("listing.umrahSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("listing.searchPlaceholder")} className="h-10 ps-9" aria-label={t("common.search")} />
          </div>
          <Button variant="outline" className="h-10 lg:hidden" onClick={() => setShowFilters((v) => !v)}>
            <SlidersHorizontal /> {t("common.filters")}
          </Button>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted sm:inline">{t("common.sortBy")}</span>
            <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-10 w-48">
              {(["recommended", "priceAsc", "priceDesc", "dateAsc", "durationAsc"] as const).map((s) => (
                <option key={s} value={s}>{t(`listing.sort.${s}`)}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className={cn("lg:block", showFilters ? "block" : "hidden")}>
            <div className="rounded-xl border border-line bg-white p-4 lg:sticky lg:top-32">
              <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
                <SlidersHorizontal className="size-4" /> {t("common.filters")}
              </p>
              {filters}
            </div>
          </aside>
          <div>
            <p className="mb-4 text-sm text-muted" aria-live="polite">{t("listing.results", { n: fmt.number(results.length) })}</p>
            {results.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-white">
                <EmptyState
                  icon={PackageSearch}
                  title={t("listing.noResults")}
                  description={t("common.noResultsHint")}
                  action={<Button variant="outline" onClick={clear}>{t("common.clearFilters")}</Button>}
                />
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((p) => <PackageCard key={p.id} pkg={p} />)}
              </div>
            )}
          </div>
        </div>
      </div>

      {compare.length > 0 && (
        <div className="sticky bottom-4 z-30 mx-auto mb-4 flex w-fit items-center gap-4 rounded-full bg-navy-900 py-2 pe-2 ps-5 text-sm text-white shadow-pop">
          <GitCompareArrows className="size-4 text-sky-brand" />
          {t("listing.compareBar", { n: fmt.number(compare.length) })}
          <Button asChild variant="sky" size="sm" className="rounded-full">
            <Link href="/compare">{t("listing.compareNow")}</Link>
          </Button>
        </div>
      )}
    </>
  );
}
