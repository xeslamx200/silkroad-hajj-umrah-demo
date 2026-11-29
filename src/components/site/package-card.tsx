"use client";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { CalendarDays, Clock3, MapPin, Users, Check, Plus, PlaneTakeoff, PlaneLanding } from "lucide-react";
import { Button } from "../ui/button";
import { Badge, Stars } from "../ui/misc";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { departureSeats, minPrice, packageReturnDate, packageStatus, upcomingDepartures, type DemoData } from "@/lib/business";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function computePackageView(
  d: Pick<DemoData, "bookings" | "travelers" | "settings" | "hotels">,
  p: TravelPackage
) {
  const status = packageStatus(d, p);
  const upcoming = upcomingDepartures(p).map((dep) => ({ ...dep, ...departureSeats(d, p, dep.date) }));
  const next = upcoming.find((x) => x.available > 0) ?? upcoming[0];
  const seatsLeft = upcoming.reduce((s, x) => s + x.available, 0);
  const mk = d.hotels.find((h) => h.id === p.makkahHotelId);
  const md = d.hotels.find((h) => h.id === p.madinahHotelId);
  return { status, upcoming, next, seatsLeft, mk, md, from: minPrice(p) };
}

export function useViewData() {
  const bookings = useData((s) => s.bookings);
  const travelers = useData((s) => s.travelers);
  const settings = useData((s) => s.settings);
  const hotels = useData((s) => s.hotels);
  return { bookings, travelers, settings, hotels };
}

export function usePackageView(p: TravelPackage) {
  return computePackageView(useViewData(), p);
}

export function PackageCard({ pkg, className }: { pkg: TravelPackage; className?: string }) {
  const { t, td, tx, fmt } = useI18n();
  const v = usePackageView(pkg);
  const compare = usePrefs((s) => s.compare);
  const toggleCompare = usePrefs((s) => s.toggleCompare);
  const inCompare = compare.includes(pkg.id);
  const full = v.status === "fully_booked";

  const onCompare = () => {
    const r = toggleCompare(pkg.id);
    if (r === "full") toast.warning(t("listing.compareFull"));
  };

  return (
    <article className={cn("group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition-shadow hover:shadow-pop", className)}>
      <Link href={`/packages/${pkg.id}`} className="relative block aspect-[16/10] overflow-hidden bg-navy-900">
        <Image
          src={pkg.image}
          alt={tx(pkg.name)}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          unoptimized={pkg.image.startsWith("data:")}
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy-950/70 to-transparent" />
        <div className="absolute start-3 top-3 flex gap-1.5">
          <Badge tone="navy" className="bg-navy-900/85 backdrop-blur">{td(`enums.packageCategory.${pkg.category}`)}</Badge>
          <Badge tone={pkg.tier === "vip" ? "warn" : pkg.tier === "premium" ? "teal" : "neutral"} className="bg-white/95">
            {td(`enums.tier.${pkg.tier}`)}
          </Badge>
        </div>
        {(v.status === "almost_full" || full) && (
          <div className="absolute end-3 top-3">
            <Badge tone={full ? "bad" : "warn"} className="bg-white/95">
              {full ? t("listing.fullyBooked") : t("listing.almostFull")}
            </Badge>
          </div>
        )}
        <div className="absolute bottom-3 start-3 flex items-center gap-1.5 text-xs font-medium text-white">
          <MapPin className="size-3.5" />
          {t("enums.city.makkah")} · {t("enums.city.madinah")}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/packages/${pkg.id}`} className="text-[17px] font-semibold leading-snug text-ink hover:text-blue-brand">
          {tx(pkg.name)}
        </Link>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[13px] text-ink-soft">
          <div className="flex items-center gap-1.5">
            <Clock3 className="size-3.5 text-muted" />
            <dd>{t("common.days", { n: fmt.number(pkg.durationDays) })}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="size-3.5 text-muted" />
            <dd className={cn(v.seatsLeft <= 5 && !full && "font-medium text-warn")}>
              {full ? t("listing.fullyBooked") : t("common.seatsLeft", { n: fmt.number(v.seatsLeft) })}
            </dd>
          </div>
          {v.next && (
            <>
              <div className="flex items-center gap-1.5">
                <PlaneTakeoff className="size-3.5 text-muted" />
                <dd>
                  <span className="sr-only">{t("listing.departure")}: </span>
                  {fmt.date(v.next.date)}
                </dd>
              </div>
              <div className="flex items-center gap-1.5">
                <PlaneLanding className="size-3.5 text-muted" />
                <dd>
                  <span className="sr-only">{t("listing.return")}: </span>
                  {fmt.date(packageReturnDate(pkg, v.next.date))}
                </dd>
              </div>
            </>
          )}
        </dl>
        {v.upcoming.length > 1 && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-blue-brand">
            <CalendarDays className="size-3.5" />
            {t("listing.moreDates", { n: fmt.number(v.upcoming.length - 1) })}
          </p>
        )}

        <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13px]">
          {v.mk && (
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-ink-soft">{tx(v.mk.name)}</span>
              <Stars n={v.mk.stars} />
            </div>
          )}
          {v.md && (
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-ink-soft">{tx(v.md.name)}</span>
              <Stars n={v.md.stars} />
            </div>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-xs text-muted">{t("common.startingFrom")}</p>
            <p className="text-xl font-bold text-navy-900 tabular">{fmt.money(v.from)}</p>
            <p className="text-[11px] text-muted">{t("common.perPerson")}</p>
          </div>
          <button
            type="button"
            onClick={onCompare}
            aria-pressed={inCompare}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors",
              inCompare ? "border-blue-brand bg-info-bg text-blue-brand" : "border-line text-muted hover:border-line-strong hover:text-ink"
            )}
          >
            {inCompare ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
            {inCompare ? t("listing.comparing") : t("listing.compare")}
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button asChild variant="outline" size="md">
            <Link href={`/packages/${pkg.id}`}>{t("listing.viewDetails")}</Link>
          </Button>
          {full ? (
            <Button variant="primary" disabled>{t("listing.fullyBooked")}</Button>
          ) : (
            <Button asChild variant="primary">
              <Link href={`/book/${pkg.id}`}>{t("listing.bookNow")}</Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
