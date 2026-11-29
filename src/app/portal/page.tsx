"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, FileWarning, Hotel, Plane, Search, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { bookingMoney, packageReturnDate, travelerDocStatuses } from "@/lib/business";
import { daysBetween, sum, todayIso } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState, Progress } from "@/components/ui/misc";
import { BookingStatusBadge } from "@/components/status";
import { BookingProgress } from "@/components/portal/parts";
import { notificationText } from "@/components/admin/common";
import { NOTIF_ICON } from "@/components/admin/notif-meta";
import { cn } from "@/lib/utils";

export default function PortalDashboard() {
  const i18n = useI18n();
  const { t, td, tx, nm, fmt, dir } = i18n;
  const router = useRouter();
  const me = useCustomerSession()!;
  const state = useData();
  const markRead = useData((s) => s.markRead);
  const today = todayIso();
  const bookings = state.bookings.filter((b) => b.customerId === me.id).sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  const live = bookings.filter((b) => b.status !== "cancelled");
  const upcoming = live.filter((b) => b.departureDate >= today && b.status !== "completed");
  const next = upcoming[0];
  const nextPkg = next ? state.packages.find((p) => p.id === next.packageId) : undefined;
  const total = sum(live, (b) => bookingMoney(state, b).gross);
  const paid = sum(live, (b) => bookingMoney(state, b).paid);
  const outstanding = sum(live, (b) => bookingMoney(state, b).remaining);
  const missing = upcoming.flatMap((b) =>
    state.travelers.filter((x) => x.bookingId === b.id).flatMap((x) => travelerDocStatuses(state.documents, x).filter((d) => d.status === "missing" || d.status === "rejected").map((d) => ({ b, x, d })))
  );
  const notifs = state.notifications.filter((n) => n.audience === "customer" && n.customerId === me.id).slice(0, 4);
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">{t("portal.welcome", { name: nm(me).split(" ")[0] })}</h1>
        <p className="mt-1 text-sm text-muted">{t("portal.welcomeSub")}</p>
      </div>

      {next && nextPkg ? (
        <div className="relative isolate overflow-hidden rounded-xl bg-navy-900 text-white shadow-pop">
          <Image src={nextPkg.image} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" unoptimized={nextPkg.image.startsWith("data:")} />
          <div className="absolute inset-0 -z-10 bg-gradient-to-l from-navy-900/40 to-navy-900 rtl:bg-gradient-to-r" />
          <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <p className="text-xs font-semibold text-sky-brand">{t("portal.upcomingTrip")}</p>
              <h2 className="mt-1 text-2xl font-bold">{tx(nextPkg.name)}</h2>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-sky-brand" />{fmt.date(next.departureDate)} → {fmt.date(packageReturnDate(nextPkg, next.departureDate))}</span>
                <span className="flex items-center gap-1.5"><Plane className="size-4 text-sky-brand" />{nextPkg.airline}</span>
                <span className="flex items-center gap-1.5"><Hotel className="size-4 text-sky-brand" />{tx(state.hotels.find((h) => h.id === nextPkg.makkahHotelId)?.name)}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <BookingStatusBadge status={next.status} />
                <span className="font-mono text-xs text-white/60" dir="ltr">{next.ref}</span>
              </div>
            </div>
            <div className="flex items-center gap-6 md:flex-col md:items-end">
              <div className="rounded-xl border border-white/15 bg-white/5 px-6 py-4 text-center backdrop-blur">
                <p className="text-5xl font-bold tabular text-white">{fmt.number(daysBetween(today, next.departureDate))}</p>
                <p className="mt-1 text-xs text-white/70">{t("portal.days")} · {t("portal.countdown")}</p>
              </div>
              <Button asChild variant="sky"><Link href={`/portal/bookings/${next.id}`}>{t("portal.viewBooking")} <Arrow /></Link></Button>
            </div>
          </div>
          <div className="border-t border-white/10 bg-white px-6 py-5 text-ink md:px-8">
            <BookingProgress booking={next} />
            <p className="mt-4 text-center text-sm text-ink-soft"><strong>{t("portal.nextStep")}:</strong> {td(`portal.next.${next.status}`)}</p>
          </div>
        </div>
      ) : (
        <Card>
          <EmptyState icon={Search} title={t("portal.noUpcoming")} description={t("portal.noUpcomingHint")} action={<Button asChild><Link href="/umrah">{t("portal.browse")}</Link></Button>} />
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title={t("portal.bookingStatus")} action={<Link href="/portal/bookings" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
          <ul className="divide-y divide-line">
            {bookings.length === 0 && <EmptyState compact title={t("portal.noBookings")} />}
            {bookings.slice(0, 4).map((b) => (
              <li key={b.id}>
                <Link href={`/portal/bookings/${b.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-canvas/60">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{tx(state.packages.find((p) => p.id === b.packageId)?.name)}</span>
                    <span className="block text-xs text-muted">{fmt.date(b.departureDate)}</span>
                  </span>
                  <BookingStatusBadge status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title={t("portal.paymentSummary")} icon={Wallet} action={<Link href="/portal/payments" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
          <CardBody className="space-y-3">
            <div className="flex justify-between text-sm"><span className="text-muted">{t("portal.totalAmount")}</span><span className="font-semibold tabular">{fmt.money(total)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted">{t("portal.paid")}</span><span className="font-semibold tabular text-ok">{fmt.money(paid)}</span></div>
            <Progress value={total ? (paid / total) * 100 : 0} tone="ok" />
            <div className="flex justify-between rounded-lg bg-canvas px-3 py-2.5"><span className="text-sm font-medium">{t("portal.outstanding")}</span><span className={cn("text-lg font-bold tabular", outstanding > 0 ? "text-bad" : "text-ok")}>{fmt.money(outstanding)}</span></div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("portal.missingDocs")} icon={FileWarning} action={<Link href="/portal/documents" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
          {missing.length === 0 ? (
            <div className="flex items-center gap-2 px-5 py-6 text-sm text-ok"><CheckCircle2 className="size-5" />{t("portal.allDocsDone")}</div>
          ) : (
            <>
              <p className="px-5 pt-3 text-xs text-muted">{t("portal.missingDocsHint")}</p>
              <ul className="divide-y divide-line">
                {missing.slice(0, 4).map(({ x, d }) => (
                  <li key={`${x.id}-${d.type}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                    <span className="min-w-0 truncate">{td(`enums.docType.${d.type}`)} — <span className="text-muted">{nm(x)}</span></span>
                    <span className={cn("shrink-0 text-xs font-medium", d.status === "rejected" ? "text-bad" : "text-warn")}>{td(`enums.docStatus.${d.status}`)}</span>
                  </li>
                ))}
              </ul>
              <div className="p-4 pt-2"><Button className="w-full" size="sm" onClick={() => router.push("/portal/documents")}>{t("common.upload")}</Button></div>
            </>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title={t("portal.importantNotifications")} action={<Link href="/portal/notifications" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
        {notifs.length === 0 ? <EmptyState compact title={t("shell.noNotifications")} /> : (
          <ul className="divide-y divide-line">
            {notifs.map((n) => {
              const m = NOTIF_ICON[n.type];
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => { markRead(n.id); if (n.link) router.push(n.link); }} className={cn("flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-start hover:bg-canvas/60", !n.read && "bg-info-bg/30")}>
                    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", m.cls)}><m.icon className="size-4" /></span>
                    <span className="min-w-0 flex-1"><span className={cn("block text-sm", !n.read && "font-semibold")}>{notificationText(n, i18n)}</span><span className="block text-xs text-muted">{fmt.relative(n.at)}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
