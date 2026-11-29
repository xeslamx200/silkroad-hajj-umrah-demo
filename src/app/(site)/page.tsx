"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, BookOpenCheck, BusFront, CalendarCheck, FileCheck2, Hotel, HeartHandshake, Landmark,
  Plane, Quote, ReceiptText, Search, ShieldCheck, Stamp, UsersRound, MapPinned, Wallet, ClipboardList, Luggage,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { Stars } from "@/components/ui/misc";
import { PackageCard } from "@/components/site/package-card";
import { ContactBlock, FaqList, SectionHeading, usePublicPackages } from "@/components/site/sections";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { PHOTOS } from "@/lib/seed-content";
import { upcomingDepartures } from "@/lib/business";

export default function HomePage() {
  const { t, fmt, dir, tx } = useI18n();
  const router = useRouter();
  const umrah = usePublicPackages("umrah");
  const hajj = usePublicPackages("hajj");
  const hotels = useData((s) => s.hotels);
  const travelers = useData((s) => s.travelers);
  const bookings = useData((s) => s.bookings);
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  const all = [...umrah, ...hajj];
  const months = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of all) for (const d of upcomingDepartures(p)) set.add(d.date.slice(0, 7));
    return [...set].sort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [umrah, hajj]);
  const departuresCount = all.reduce((s, p) => s + upcomingDepartures(p).length, 0);
  const completedIds = new Set(bookings.filter((b) => b.status === "completed").map((b) => b.id));
  const pilgrims = travelers.filter((x) => completedIds.has(x.bookingId)).length;

  const [type, setType] = React.useState<"umrah" | "hajj">("umrah");
  const [month, setMonth] = React.useState("");
  const [seats, setSeats] = React.useState("1");

  const featuredUmrah = umrah.filter((p) => p.featured).slice(0, 4);
  const featuredHajj = hajj.filter((p) => p.featured).slice(0, 3);

  const why = [
    { icon: BookOpenCheck, k: "guides" },
    { icon: Hotel, k: "hotels" },
    { icon: ReceiptText, k: "pricing" },
    { icon: Wallet, k: "installments" },
    { icon: FileCheck2, k: "documents" },
    { icon: HeartHandshake, k: "support" },
  ] as const;
  const services = [
    { icon: Stamp, k: "visa" },
    { icon: Plane, k: "flights" },
    { icon: Hotel, k: "hotels" },
    { icon: BusFront, k: "transport" },
    { icon: MapPinned, k: "ziyarat" },
    { icon: UsersRound, k: "groups" },
  ] as const;
  const steps = [
    { icon: Search, k: "s1" },
    { icon: ClipboardList, k: "s2" },
    { icon: ShieldCheck, k: "s3" },
    { icon: Luggage, k: "s4" },
  ] as const;

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="relative isolate overflow-hidden bg-navy-900">
        <Image src={PHOTOS.tawafNight} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-center opacity-90" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-l from-navy-900/10 via-navy-900/70 to-navy-900/95 rtl:bg-gradient-to-r" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-navy-900/80 to-transparent" />
        <div className="mx-auto max-w-7xl px-4 pb-36 pt-20 sm:px-6 md:pb-44 md:pt-28">
          <div className="max-w-2xl animate-slide-up">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] font-medium text-sky-brand backdrop-blur">
              <Landmark className="size-4" />
              {t("hero.eyebrow")}
            </p>
            <h1 className="text-4xl font-bold leading-[1.25] text-white sm:text-5xl sm:leading-[1.2] lg:text-[56px]">{t("hero.title")}</h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">{t("hero.subtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="sky" size="xl">
                <Link href="/umrah">
                  {t("hero.ctaUmrah")} <Arrow />
                </Link>
              </Button>
              <Button asChild variant="outline-light" size="xl">
                <Link href="/hajj">{t("hero.ctaHajj")}</Link>
              </Button>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/15 pt-6">
              {[
                [all.length, t("hero.statPackages")],
                [departuresCount, t("hero.statDepartures")],
                [pilgrims, t("hero.statPilgrims")],
              ].map(([n, l], i) => (
                <div key={i}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-3xl font-bold text-white tabular">{fmt.number(n as number)}</dd>
                  <dd className="mt-1 text-[13px] leading-snug text-white/60">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ---------------- Quick search ---------------- */}
      <div className="relative z-10 mx-auto -mt-20 max-w-5xl px-4 sm:px-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = new URLSearchParams();
            if (month) q.set("month", month);
            if (Number(seats) > 1) q.set("seats", seats);
            router.push(`/${type}${q.size ? `?${q}` : ""}`);
          }}
          className="grid gap-4 rounded-xl border border-line bg-white p-5 shadow-pop sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
        >
          <Field label={t("hero.searchType")}>
            <Select value={type} onChange={(e) => setType(e.target.value as "umrah" | "hajj")}>
              <option value="umrah">{t("enums.packageType.umrah")}</option>
              <option value="hajj">{t("enums.packageType.hajj")}</option>
            </Select>
          </Field>
          <Field label={t("hero.searchMonth")}>
            <Select value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">{t("hero.anyMonth")}</option>
              {months.map((m) => (
                <option key={m} value={m}>{fmt.monthLong(m)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("hero.searchTravelers")}>
            <Select value={seats} onChange={(e) => setSeats(e.target.value)}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{fmt.number(n)}</option>
              ))}
            </Select>
          </Field>
          <Button type="submit" size="lg" className="sm:col-span-2 lg:col-span-1">
            <Search /> {t("hero.searchBtn")}
          </Button>
        </form>
      </div>

      {/* ---------------- Featured Umrah ---------------- */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <SectionHeading
          align="start"
          eyebrow={t("enums.packageType.umrah")}
          title={t("home.featuredUmrah")}
          subtitle={t("home.featuredUmrahSub")}
          action={
            <Button asChild variant="outline">
              <Link href="/umrah">
                {t("home.viewAllUmrah")} <Arrow />
              </Link>
            </Button>
          }
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredUmrah.map((p) => (
            <PackageCard key={p.id} pkg={p} />
          ))}
        </div>
      </section>

      {/* ---------------- Featured Hajj ---------------- */}
      <section className="mt-24 bg-canvas py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            align="start"
            eyebrow={t("enums.packageType.hajj")}
            title={t("home.featuredHajj")}
            subtitle={t("home.featuredHajjSub")}
            action={
              <Button asChild variant="outline">
                <Link href="/hajj">
                  {t("home.viewAllHajj")} <Arrow />
                </Link>
              </Button>
            }
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredHajj.map((p) => (
              <PackageCard key={p.id} pkg={p} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Why Silk Road ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHeading eyebrow={t("brand.name")} title={t("home.whyTitle")} subtitle={t("home.whySub")} />
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {why.map(({ icon: Icon, k }) => (
            <div key={k} className="bg-white p-7">
              <Icon className="size-6 text-teal-brand" strokeWidth={1.75} />
              <h3 className="mt-4 text-[17px] font-semibold text-navy-900">{t(`home.why.${k}`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t(`home.why.${k}Text`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Services ---------------- */}
      <section className="navy-pattern py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading light eyebrow={t("nav.services")} title={t("home.servicesTitle")} subtitle={t("home.servicesSub")} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map(({ icon: Icon, k }) => (
              <div key={k} className="rounded-xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:bg-white/[0.07]">
                <div className="flex size-11 items-center justify-center rounded-lg bg-sky-brand/15 text-sky-brand">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-4 text-[17px] font-semibold text-white">{t(`home.services.${k}`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{t(`home.services.${k}Text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- How booking works ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHeading eyebrow={t("nav.bookNow")} title={t("home.howTitle")} subtitle={t("home.howSub")} />
        <ol className="grid gap-8 md:grid-cols-4">
          {steps.map(({ icon: Icon, k }, i) => (
            <li key={k} className="relative">
              {i < steps.length - 1 && <span className="absolute top-6 hidden h-px w-[calc(100%-3rem)] bg-line-strong md:block ltr:left-14 rtl:right-14" />}
              <div className="relative flex size-12 items-center justify-center rounded-full border-2 border-navy-900 bg-white text-navy-900">
                <Icon className="size-5" />
                <span className="absolute -top-1.5 flex size-5 items-center justify-center rounded-full bg-teal-brand text-[11px] font-bold text-white ltr:-right-1.5 rtl:-left-1.5">
                  {fmt.number(i + 1)}
                </span>
              </div>
              <h3 className="mt-5 text-[17px] font-semibold text-navy-900">{t(`home.how.${k}`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t(`home.how.${k}Text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- Hotels ---------------- */}
      <section className="bg-canvas py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading align="start" eyebrow={t("details.hotels")} title={t("home.hotelsTitle")} subtitle={t("home.hotelsSub")} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {hotels.filter((h) => h.active).slice(0, 8).map((h) => (
              <div key={h.id} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="relative aspect-[4/3]">
                  <Image src={h.image} alt={tx(h.name)} fill sizes="(max-width:768px) 100vw, 25vw" className="object-cover" unoptimized={h.image.startsWith("data:")} />
                  <span className="absolute start-3 top-3 rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium text-navy-900">
                    {t(`enums.city.${h.city}`)}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-snug text-ink">{tx(h.name)}</h3>
                    <Stars n={h.stars} className="mt-1 shrink-0" />
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-soft">
                    <MapPinned className="size-3.5 text-teal-brand" />
                    {t("common.meters", { n: fmt.number(h.distanceM) })} {t("common.fromHaram")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Testimonials ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHeading title={t("home.testimonialsTitle")} subtitle={<span className="text-xs text-muted">{t("home.testimonialsNote")}</span>} />
        <div className="grid gap-6 md:grid-cols-3">
          {([1, 2, 3] as const).map((i) => (
            <figure key={i} className="flex flex-col rounded-xl border border-line bg-white p-6">
              <Quote className="size-6 text-sky-brand rtl:-scale-x-100" />
              <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink">{t(`home.testimonials.t${i}`)}</blockquote>
              <figcaption className="mt-5 border-t border-line pt-4">
                <p className="text-sm font-semibold text-navy-900">{t(`home.testimonials.t${i}n`)}</p>
                <p className="text-xs text-muted">{t(`home.testimonials.t${i}t`)}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="bg-canvas py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <SectionHeading align="start" eyebrow="FAQ" title={t("home.faqTitle")} />
            <div className="relative hidden aspect-[4/5] overflow-hidden rounded-xl lg:block">
              <Image src={PHOTOS.umbrellas} alt="" fill sizes="30vw" className="object-cover" />
            </div>
          </div>
          <FaqList />
        </div>
      </section>

      {/* ---------------- Contact ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHeading eyebrow={t("nav.contact")} title={t("home.contactTitle")} subtitle={t("home.contactSub")} />
        <ContactBlock />
      </section>

      {/* ---------------- Final CTA ---------------- */}
      <section className="relative isolate overflow-hidden bg-navy-900">
        <Image src={PHOTOS.haramWide} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-25" />
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6">
          <CalendarCheck className="size-8 text-sky-brand" />
          <h2 className="text-3xl font-bold text-white sm:text-4xl">{t("home.finalCtaTitle")}</h2>
          <p className="max-w-xl text-white/75">{t("home.finalCtaText")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="sky" size="xl">
              <Link href="/umrah">{t("hero.ctaUmrah")}</Link>
            </Button>
            <Button asChild variant="outline-light" size="xl">
              <Link href="/hajj">{t("hero.ctaHajj")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
