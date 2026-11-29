"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays, Check, Clock3, FileText, Hotel, Info, MapPin, MessageCircle, Phone, Plane, PlaneLanding,
  PlaneTakeoff, ShieldAlert, Users, X, GitCompareArrows, BedDouble, AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { isPubliclyVisible, packageReturnDate } from "@/lib/business";
import { usePackageView } from "@/components/site/package-card";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Stars } from "@/components/ui/misc";
import { PackageStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { RoomType } from "@/lib/types";

export default function PackageDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const pkg = useData((s) => s.packages.find((p) => p.id === id));
  const { t } = useI18n();
  if (!pkg) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24">
        <EmptyState icon={AlertTriangle} title={t("common.notFound")} description={t("common.notFoundHint")} action={<Button asChild><Link href="/umrah">{t("compare.browse")}</Link></Button>} />
      </div>
    );
  }
  return <Details id={pkg.id} />;
}

function Section({ id, title, icon: Icon, children }: { id: string; title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 rounded-xl border border-line bg-white p-6">
      <h2 className="mb-5 flex items-center gap-2.5 text-lg font-semibold text-navy-900">
        <Icon className="size-5 text-teal-brand" /> {title}
      </h2>
      {children}
    </section>
  );
}

function Details({ id }: { id: string }) {
  const { t, td, tx, fmt } = useI18n();
  const pkg = useData((s) => s.packages.find((p) => p.id === id))!;
  const settings = useData((s) => s.settings);
  const bookings = useData((s) => s.bookings);
  const travelers = useData((s) => s.travelers);
  const v = usePackageView(pkg);
  const compare = usePrefs((s) => s.compare);
  const toggleCompare = usePrefs((s) => s.toggleCompare);
  const visible = isPubliclyVisible({ bookings, travelers, settings }, pkg);
  const [selectedDate, setSelectedDate] = React.useState(v.next?.date ?? "");
  const [activeImg, setActiveImg] = React.useState(pkg.image);
  const full = v.status === "fully_booked";
  const c = settings.cancellation;
  const nights = pkg.makkahNights + pkg.madinahNights;
  const bookHref = `/book/${pkg.id}${selectedDate ? `?date=${selectedDate}` : ""}`;

  const nav = [
    ["overview", t("details.overview")],
    ["itinerary", t("details.itinerary")],
    ["hotels", t("details.hotels")],
    ["prices", t("details.roomTypes")],
    ["departures", t("details.departures")],
    ["policy", t("details.cancellation")],
  ] as const;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-navy-900">
        <Image src={pkg.image} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-40" unoptimized={pkg.image.startsWith("data:")} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-900 via-navy-900/70 to-navy-900/30" />
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 md:pt-16">
          <p className="text-[13px] font-medium text-sky-brand">
            <Link href="/" className="hover:underline">{t("nav.home")}</Link> /{" "}
            <Link href={`/${pkg.type}`} className="hover:underline">{pkg.type === "hajj" ? t("nav.hajj") : t("nav.umrah")}</Link>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="navy" className="bg-white/10">{td(`enums.packageCategory.${pkg.category}`)}</Badge>
            <Badge tone={pkg.tier === "vip" ? "warn" : "teal"}>{td(`enums.tier.${pkg.tier}`)}</Badge>
            {(v.status === "almost_full" || full || !visible) && <PackageStatusBadge status={v.status} />}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-white md:text-[40px] md:leading-tight">{tx(pkg.name)}</h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-white/75">{tx(pkg.summary)}</p>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/85">
            <span className="inline-flex items-center gap-2"><Clock3 className="size-4 text-sky-brand" />{t("details.durationValue", { days: fmt.number(pkg.durationDays), nights: fmt.number(nights) })}</span>
            <span className="inline-flex items-center gap-2"><Plane className="size-4 text-sky-brand" />{pkg.airline}</span>
            <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-sky-brand" />{t("enums.city.makkah")} · {t("enums.city.madinah")}</span>
            <span className="inline-flex items-center gap-2"><Users className="size-4 text-sky-brand" />{full ? t("listing.fullyBooked") : t("common.seatsLeft", { n: fmt.number(v.seatsLeft) })}</span>
          </div>
        </div>
      </section>

      <nav className="sticky top-[84px] z-30 border-b border-line bg-white/95 backdrop-blur md:top-[120px]" aria-label="Sections">
        <div className="scroll-thin mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {nav.map(([k, l]) => (
            <a key={k} href={`#${k}`} className="shrink-0 border-b-2 border-transparent px-3 py-3 text-sm font-medium text-muted hover:border-navy-900 hover:text-ink">{l}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          {!visible && (
            <div className="flex items-start gap-3 rounded-xl border border-warn/30 bg-warn-bg p-4 text-sm text-warn">
              <Info className="mt-0.5 size-4 shrink-0" /> {t("details.unavailable")}
            </div>
          )}

          <Section id="overview" title={t("details.overview")} icon={Info}>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-subtle">
                <Image src={activeImg} alt={tx(pkg.name)} fill sizes="(max-width:1024px) 100vw, 560px" className="object-cover" unoptimized={activeImg.startsWith("data:")} />
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-1 sm:grid-rows-3">
                {[pkg.image, ...pkg.gallery.filter((g) => g !== pkg.image)].slice(0, 3).map((g) => (
                  <button key={g} type="button" onClick={() => setActiveImg(g)} className={cn("relative aspect-[16/10] cursor-pointer overflow-hidden rounded-lg ring-2 sm:aspect-auto", activeImg === g ? "ring-blue-brand" : "ring-transparent")} aria-label={t("details.gallery")}>
                    <Image src={g} alt="" fill sizes="180px" className="object-cover" unoptimized={g.startsWith("data:")} />
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{tx(pkg.summary)}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-lg bg-canvas p-4 text-sm md:grid-cols-4">
              <div><dt className="text-xs text-muted">{t("details.duration")}</dt><dd className="mt-0.5 font-semibold">{t("common.days", { n: fmt.number(pkg.durationDays) })}</dd></div>
              <div><dt className="text-xs text-muted">{t("details.airline")}</dt><dd className="mt-0.5 font-semibold">{pkg.airline}</dd></div>
              <div><dt className="text-xs text-muted">{t("details.makkahHotel")}</dt><dd className="mt-0.5 font-semibold">{t("common.nights", { n: fmt.number(pkg.makkahNights) })}</dd></div>
              <div><dt className="text-xs text-muted">{t("details.madinahHotel")}</dt><dd className="mt-0.5 font-semibold">{t("common.nights", { n: fmt.number(pkg.madinahNights) })}</dd></div>
            </dl>
          </Section>

          <Section id="itinerary" title={t("details.itinerary")} icon={CalendarDays}>
            <ol className="relative space-y-6 ps-8 before:absolute before:inset-y-2 before:start-[11px] before:w-px before:bg-line-strong">
              {pkg.itinerary.map((d, i) => (
                <li key={i} className="relative">
                  <span className={cn("absolute -start-8 top-0.5 flex size-6 items-center justify-center rounded-full border-2 bg-white text-[11px] font-bold", i === 0 || i === pkg.itinerary.length - 1 ? "border-teal-brand text-teal-brand" : "border-navy-900 text-navy-900")}>
                    {fmt.number(i + 1)}
                  </span>
                  <p className="text-xs font-semibold text-teal-brand-dark">
                    {d.toDay && d.toDay > d.day ? t("details.daysRange", { from: fmt.number(d.day), to: fmt.number(d.toDay) }) : t("details.dayN", { n: fmt.number(d.day) })}
                  </p>
                  <h3 className="mt-0.5 font-semibold text-ink">{tx(d.title)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{tx(d.description)}</p>
                </li>
              ))}
            </ol>
            {pkg.itineraryPdf && (
              <Button variant="outline" className="mt-6" onClick={() => toast.info(t("common.demoOnly"), { description: t("packagesAdmin.pdfNote") })}>
                <FileText /> {t("details.planDownload")} — {pkg.itineraryPdf.name}
              </Button>
            )}
          </Section>

          <Section id="flights" title={t("details.flights")} icon={Plane}>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                [PlaneTakeoff, t("details.departureAirport"), t(`airports.${pkg.departureAirport}` as "airports.CAI")],
                [PlaneLanding, t("details.arrivalAirport"), t(`airports.${pkg.arrivalAirport}` as "airports.CAI")],
                [Plane, t("details.returnAirport"), t(`airports.${pkg.returnAirport}` as "airports.CAI")],
              ].map(([Icon, label, value], i) => {
                const I = Icon as React.ElementType;
                return (
                  <div key={i} className="rounded-lg border border-line p-4">
                    <I className="size-5 text-blue-brand" />
                    <p className="mt-2 text-xs text-muted">{label as string}</p>
                    <p className="mt-0.5 text-sm font-semibold">{value as string}</p>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-ink-soft">{t("details.airline")}: <strong>{pkg.airline}</strong></p>
          </Section>

          <Section id="hotels" title={t("details.hotels")} icon={Hotel}>
            <div className="grid gap-5 md:grid-cols-2">
              {[
                [v.mk, t("details.makkahHotel"), pkg.makkahNights],
                [v.md, t("details.madinahHotel"), pkg.madinahNights],
              ].map(([h, label, n], i) => {
                const hotel = h as typeof v.mk;
                if (!hotel) return null;
                return (
                  <div key={i} className="overflow-hidden rounded-lg border border-line">
                    <div className="relative aspect-[16/9]">
                      <Image src={hotel.image} alt={tx(hotel.name)} fill sizes="(max-width:768px) 100vw, 400px" className="object-cover" unoptimized={hotel.image.startsWith("data:")} />
                      <span className="absolute start-3 top-3 rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium text-navy-900">{label as string}</span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold">{tx(hotel.name)}</h3>
                        <Stars n={hotel.stars} className="mt-1" />
                      </div>
                      <p className="mt-1 text-xs text-muted">{tx(hotel.address)}</p>
                      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                        <div><dt className="text-xs text-muted">{t("details.distance")}</dt><dd className="font-semibold">{t("common.meters", { n: fmt.number(hotel.distanceM) })}</dd></div>
                        <div><dt className="text-xs text-muted">{t("details.stay")}</dt><dd className="font-semibold">{t("common.nights", { n: fmt.number(n as number) })}</dd></div>
                      </dl>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {hotel.amenities.slice(0, 5).map((a) => <Badge key={a} tone="neutral">{td(`amenities.${a}`)}</Badge>)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section id="prices" title={t("details.roomTypes")} icon={BedDouble}>
            <div className="grid gap-3 sm:grid-cols-3">
              {(["double", "triple", "quad"] as RoomType[]).map((r) => (
                <div key={r} className="rounded-lg border border-line p-4">
                  <p className="font-semibold">{td(`enums.roomType.${r}`)}</p>
                  <p className="text-xs text-muted">{td(`enums.roomTypeHint.${r}`)}</p>
                  <p className="mt-3 text-xl font-bold text-navy-900 tabular">{fmt.money(pkg.prices[r])}</p>
                  <p className="text-[11px] text-muted">{t("common.perPerson")}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold">{t("details.included")}</h3>
                <ul className="space-y-2">
                  {pkg.included.map((s) => (
                    <li key={s} className="flex items-start gap-2 text-sm text-ink-soft"><Check className="mt-0.5 size-4 shrink-0 text-ok" />{td(`services.${s}`)}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold">{t("details.excluded")}</h3>
                <ul className="space-y-2">
                  {pkg.excluded.map((s) => (
                    <li key={s} className="flex items-start gap-2 text-sm text-ink-soft"><X className="mt-0.5 size-4 shrink-0 text-bad" />{td(`services.${s}`)}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Section>

          <Section id="departures" title={t("details.departures")} icon={CalendarDays}>
            {v.upcoming.length === 0 ? (
              <p className="text-sm text-muted">{t("details.unavailable")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs text-muted">
                      <th className="py-2 text-start font-medium">{t("listing.departure")}</th>
                      <th className="py-2 text-start font-medium">{t("listing.return")}</th>
                      <th className="py-2 text-start font-medium">{t("common.hijri")}</th>
                      <th className="py-2 text-start font-medium">{t("details.seatsLeft")}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {v.upcoming.map((d) => (
                      <tr key={d.id} className="border-b border-line/70 last:border-0">
                        <td className="py-3 font-medium">{fmt.date(d.date)}</td>
                        <td className="py-3">{fmt.date(packageReturnDate(pkg, d.date))}</td>
                        <td className="py-3 text-ink-soft">{fmt.hijri(d.date)}</td>
                        <td className="py-3">
                          {d.available === 0 ? <Badge tone="bad">{t("booking.full")}</Badge> : <span className={cn("tabular", d.available <= 5 && "font-semibold text-warn")}>{fmt.number(d.available)} / {fmt.number(d.total)}</span>}
                        </td>
                        <td className="py-3 text-end">
                          <Button size="sm" variant={selectedDate === d.date ? "primary" : "outline"} disabled={d.available === 0 || !visible} onClick={() => setSelectedDate(d.date)}>
                            {selectedDate === d.date && <Check />} {t("details.selectDate")}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-xs text-muted">{t("details.hijriNote")}</p>
              </div>
            )}
          </Section>

          <Section id="policy" title={t("details.cancellation")} icon={ShieldAlert}>
            <ul className="space-y-2 text-sm text-ink-soft">
              <li className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-ok" />{t("details.cancel1", { days: c.fullRefundDays, percent: c.fullRefundPercent })}</li>
              <li className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-orange-brand" />{t("details.cancel2", { days: c.partialRefundDays, to: c.fullRefundDays - 1, percent: c.partialRefundPercent })}</li>
              <li className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-bad" />{t("details.cancel3", { days: c.partialRefundDays, percent: c.lateRefundPercent })}</li>
            </ul>
            <h3 className="mb-3 mt-6 text-sm font-semibold text-ink">{t("details.instructions")}</h3>
            <ul className="space-y-2 text-sm text-ink-soft">
              {(["ins1", "ins2", "ins3", "ins4", "ins5"] as const).map((k) => (
                <li key={k} className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0 text-blue-brand" />{t(`details.${k}`, { months: settings.passportMinValidityMonths })}</li>
              ))}
            </ul>
          </Section>
        </div>

        {/* ---------------- Booking sidebar ---------------- */}
        <aside className="space-y-4 lg:sticky lg:top-44 lg:self-start">
          <div className="rounded-xl border border-line bg-white p-5 shadow-card">
            <p className="text-xs text-muted">{t("details.perPersonFrom")}</p>
            <p className="mt-1 text-3xl font-bold text-navy-900 tabular">{fmt.money(v.from)}</p>
            <div className="mt-4 space-y-2 border-y border-line py-4 text-sm">
              {(["quad", "triple", "double"] as RoomType[]).map((r) => (
                <div key={r} className="flex justify-between"><span className="text-ink-soft">{td(`enums.roomType.${r}`)}</span><span className="font-semibold tabular">{fmt.money(pkg.prices[r])}</span></div>
              ))}
            </div>
            {selectedDate && (
              <div className="mt-4 rounded-lg bg-canvas p-3 text-sm">
                <p className="text-xs text-muted">{t("listing.departure")}</p>
                <p className="font-semibold">{fmt.dateLong(selectedDate)}</p>
                <p className="text-xs text-muted">{fmt.hijri(selectedDate)}</p>
              </div>
            )}
            {full || !visible ? (
              <Button className="mt-4 w-full" size="lg" disabled>{full ? t("listing.fullyBooked") : t("details.unavailable")}</Button>
            ) : (
              <Button asChild className="mt-4 w-full" size="lg">
                <Link href={bookHref}>{t("details.bookThis")}</Link>
              </Button>
            )}
            <Button
              variant="outline"
              className="mt-2 w-full"
              onClick={() => toggleCompare(pkg.id) === "full" && toast.warning(t("listing.compareFull"))}
            >
              <GitCompareArrows /> {compare.includes(pkg.id) ? t("listing.comparing") : t("listing.compare")}
            </Button>
          </div>
          <div className="navy-pattern rounded-xl p-5 text-white">
            <p className="font-semibold">{t("details.needHelp")}</p>
            <p className="mt-1 text-sm text-white/70">{t("details.needHelpText")}</p>
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex items-center gap-2"><MessageCircle className="size-4 text-sky-brand" /><span dir="ltr">{settings.companyWhatsapp}</span></p>
              <p className="flex items-center gap-2"><Phone className="size-4 text-sky-brand" /><span dir="ltr">{settings.companyPhone}</span></p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
