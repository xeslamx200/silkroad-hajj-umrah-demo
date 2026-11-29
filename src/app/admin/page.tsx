"use client";
import * as React from "react";
import Link from "next/link";
import {
  Banknote, CalendarCheck2, Users, UsersRound, Route, PlaneTakeoff, Clock, Scale, Sparkles, FileClock, Wallet,
  IdCard, FileText, Table2, LineChart as LineIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { bookingMoney, financeSummary, lastNMonths, monthKey, packageReturnDate, passportValidForTrip } from "@/lib/business";
import { daysBetween, sum, todayIso, addDays } from "@/lib/utils";
import { Card, CardHeader, CardBody, Progress, EmptyState, Badge } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/form";
import { KpiCard, PageHeader, PersonCell, useLookups } from "@/components/admin/common";
import { CHART, Legend, MonthlyBars, MonthlyLines, RankBars, StackedShare } from "@/components/admin/charts";
import { BookingStatusBadge, DocStatusBadge, TripStatusBadge, bookingStatusMeta } from "@/components/status";
import type { BookingStatus } from "@/lib/types";

const STATUS_COLORS: Record<BookingStatus, string> = {
  new: "#0184d8", under_review: "#8a91a8", waiting_documents: "#fda007", waiting_payment: "#b26a00",
  confirmed: "#2f8a3c", cancelled: "#c81e25", completed: "#04113d",
};

export default function OverviewPage() {
  const { t, td, tx, nm, fmt } = useI18n();
  const { staff, can } = usePermissions();
  const state = useData();
  const lk = useLookups();
  const { bookings, customers, travelers, trips, payments, documents, packages } = state;
  const today = todayIso();
  const thisMonth = today.slice(0, 7);
  const showFinance = can("payments.view") || can("reports.view");
  const [revView, setRevView] = React.useState<"chart" | "table">("chart");

  const m = (() => {
    const fin = financeSummary(state);
    const live = bookings.filter((b) => b.status !== "cancelled");
    const liveIds = new Set(live.map((b) => b.id));
    const liveTravelers = travelers.filter((x) => liveIds.has(x.bookingId));
    const repeat = customers.filter((c) => bookings.filter((b) => b.customerId === c.id && b.status !== "cancelled").length > 1).length;
    const activeTrips = trips.filter((x) => ["preparing", "ready", "in_progress"].includes(x.status));
    const soonDeps = new Set(live.filter((b) => b.departureDate >= today && b.departureDate <= addDays(today, 60)).map((b) => `${b.packageId}|${b.departureDate}`));
    const pendingPays = payments.filter((p) => p.status === "pending" && p.kind !== "refund");
    const months = lastNMonths(12);
    const series = months.map((mo) => {
      const booked = sum(bookings.filter((b) => monthKey(b.createdAt) === mo), (b) => bookingMoney(state, b).gross);
      const collected = sum(payments.filter((p) => p.status === "completed" && monthKey(p.date) === mo), (p) => (p.kind === "refund" ? -p.amount : p.amount));
      const count = bookings.filter((b) => monthKey(b.createdAt) === mo).length;
      return { month: mo, booked, collected, count };
    });
    const byPkg = packages
      .map((p) => ({ p, value: sum(live.filter((b) => b.packageId === p.id), (b) => bookingMoney(state, b).gross), n: live.filter((b) => b.packageId === p.id).length }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value);
    const statuses = (Object.keys(STATUS_COLORS) as BookingStatus[]).map((s) => ({ s, n: bookings.filter((b) => b.status === s).length }));
    const expiring = liveTravelers.filter((x) => {
      const b = lk.booking.get(x.bookingId);
      const p = b && lk.pkg.get(b.packageId);
      return b && p && b.departureDate >= today && !passportValidForTrip(x, packageReturnDate(p, b.departureDate), state.settings.passportMinValidityMonths);
    });
    return { fin, live, liveTravelers, repeat, activeTrips, soonDeps, pendingPays, series, byPkg, statuses, expiring };
  })();

  const upcoming = trips.filter((x) => x.departureDate >= today).sort((a, b) => a.departureDate.localeCompare(b.departureDate)).slice(0, 5);
  const recentBookings = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const recentCustomers = [...customers].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)).slice(0, 5);
  const pendingDocs = documents.filter((d) => d.status === "uploaded" || d.status === "under_review").sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  const newReq = bookings.filter((b) => b.status === "new").length;
  const waitingPay = bookings.filter((b) => b.status === "waiting_payment").length;

  const attention = [
    { n: newReq, label: t("overview.attNew", { n: fmt.number(newReq) }), href: "/admin/bookings?status=new", icon: Sparkles, show: can("bookings.view") },
    { n: pendingDocs.length, label: t("overview.attDocs", { n: fmt.number(pendingDocs.length) }), href: "/admin/documents", icon: FileClock, show: can("documents.view") },
    { n: waitingPay, label: t("overview.attPayments", { n: fmt.number(waitingPay) }), href: "/admin/bookings?status=waiting_payment", icon: Wallet, show: can("bookings.view") },
    { n: m.expiring.length, label: t("overview.attPassports", { n: fmt.number(m.expiring.length) }), href: "/admin/documents?tab=expiry", icon: IdCard, show: can("documents.view") || can("travelers.view") },
  ].filter((a) => a.show && a.n > 0);

  return (
    <div className="space-y-6">
      <PageHeader title={t("overview.greeting", { name: staff ? nm(staff).split(" ")[0] : "" })} description={t("overview.sub", { date: fmt.dateLong(today) })} />

      {attention.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warn/25 bg-warn-bg/60 px-4 py-3">
          <span className="me-2 text-[13px] font-semibold text-warn">{t("overview.attention")}</span>
          {attention.map((a, i) => (
            <Link key={i} href={a.href} className="inline-flex items-center gap-1.5 rounded-full border border-warn/20 bg-white px-3 py-1 text-[13px] font-medium text-ink hover:border-warn/50">
              <a.icon className="size-3.5 text-warn" /> {a.label}
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {showFinance && <KpiCard label={t("overview.totalRevenue")} value={fmt.moneyCompact(m.fin.revenue)} hint={`${t("overview.collected")}: ${fmt.moneyCompact(m.fin.collected)}`} icon={Banknote} accent="green" href={can("reports.view") ? "/admin/reports" : undefined} />}
        <KpiCard label={t("overview.totalBookings")} value={fmt.number(bookings.length)} hint={t("overview.newThisMonth", { n: fmt.number(bookings.filter((b) => b.createdAt.startsWith(thisMonth)).length) })} icon={CalendarCheck2} accent="blue" href="/admin/bookings" />
        <KpiCard label={t("overview.totalCustomers")} value={fmt.number(customers.length)} hint={t("overview.repeatShare", { n: fmt.number(m.repeat) })} icon={Users} accent="teal" href={can("customers.view") ? "/admin/customers" : undefined} />
        <KpiCard label={t("overview.totalTravelers")} value={fmt.number(m.liveTravelers.length)} hint={t("overview.inTrips", { n: fmt.number(m.liveTravelers.filter((x) => x.tripId).length) })} icon={UsersRound} accent="navy" href={can("travelers.view") ? "/admin/travelers" : undefined} />
        <KpiCard label={t("overview.activeTrips")} value={fmt.number(m.activeTrips.length)} icon={Route} accent="teal" href={can("trips.view") ? "/admin/trips" : undefined} />
        <KpiCard label={t("overview.upcomingDepartures")} value={fmt.number(m.soonDeps.size)} icon={PlaneTakeoff} accent="blue" href={can("trips.view") ? "/admin/trips" : undefined} />
        {showFinance && <KpiCard label={t("overview.pendingPayments")} value={fmt.moneyCompact(m.fin.pending)} hint={`${fmt.number(m.pendingPays.length)} · ${t("overview.pendingPaymentsHint")}`} icon={Clock} accent="orange" href="/admin/payments?status=pending" />}
        {showFinance && <KpiCard label={t("overview.outstanding")} value={fmt.moneyCompact(m.fin.outstanding)} icon={Scale} accent="red" href={can("reports.view") ? "/admin/reports#outstanding" : "/admin/payments"} />}
      </div>

      {showFinance && (
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardHeader
              title={t("overview.revenueChart")}
              description={t("overview.revenueChartSub")}
              action={
                <Segmented size="sm" value={revView} onChange={setRevView} options={[
                  { value: "chart", label: <LineIcon className="size-3.5" aria-label={t("overview.viewChart")} /> },
                  { value: "table", label: <Table2 className="size-3.5" aria-label={t("overview.viewTable")} /> },
                ]} />
              }
            />
            <CardBody>
              {revView === "chart" ? (
                <>
                  <Legend items={[{ color: CHART[0], label: t("overview.bookedValue") }, { color: CHART[1], label: t("overview.collectedValue") }]} />
                  <div className="mt-3">
                    <MonthlyLines data={m.series} series={[{ key: "booked", label: t("overview.bookedValue"), color: CHART[0] }, { key: "collected", label: t("overview.collectedValue"), color: CHART[1] }]} />
                  </div>
                </>
              ) : (
                <div className="max-h-[300px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-line text-xs text-muted"><th className="py-2 text-start font-medium">{t("common.month")}</th><th className="py-2 text-end font-medium">{t("overview.bookedValue")}</th><th className="py-2 text-end font-medium">{t("overview.collectedValue")}</th></tr></thead>
                    <tbody>
                      {m.series.map((r) => (
                        <tr key={r.month} className="border-b border-line/60"><td className="py-2">{fmt.monthLong(r.month)}</td><td className="py-2 text-end tabular">{fmt.money(r.booked)}</td><td className="py-2 text-end tabular">{fmt.money(r.collected)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={t("overview.bookingTrend")} description={t("overview.bookingTrendSub")} />
            <CardBody>
              <MonthlyBars data={m.series.map((x) => ({ month: x.month, value: x.count }))} label={t("overview.bookingsLabel")} />
            </CardBody>
          </Card>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        {showFinance && (
          <Card>
            <CardHeader title={t("overview.packagePerformance")} description={t("overview.packagePerformanceSub")} />
            <CardBody>
              <RankBars
                items={m.byPkg.slice(0, 7).map((x) => ({ label: tx(x.p.name), value: x.value, sub: `${fmt.number(x.n)} ${t("modules.bookings")}` }))}
                format={(v) => fmt.moneyCompact(v)}
              />
            </CardBody>
          </Card>
        )}
        <Card className={showFinance ? "" : "xl:col-span-2"}>
          <CardHeader title={t("overview.statusDistribution")} />
          <CardBody>
            <StackedShare
              items={m.statuses.map(({ s, n }) => {
                const Icon = bookingStatusMeta[s].icon;
                return { key: s, label: td(`enums.bookingStatus.${s}`), value: n, color: STATUS_COLORS[s], icon: <Icon className="size-3.5 text-muted" /> };
              })}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t("overview.upcomingSchedule")} action={can("trips.view") && <Link href="/admin/trips" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
          <ul className="divide-y divide-line">
            {upcoming.length === 0 && <EmptyState compact icon={Route} title={t("common.noData")} />}
            {upcoming.map((tr) => {
              const used = travelers.filter((x) => x.tripId === tr.id).length;
              const days = daysBetween(today, tr.departureDate);
              return (
                <li key={tr.id}>
                  <Link href={`/admin/trips/${tr.id}`} className="block px-5 py-3 hover:bg-canvas/70">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold">{tx(lk.pkg.get(tr.packageId)?.name)}</span>
                      <TripStatusBadge status={tr.status} />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-muted">
                      <span>{tr.code} · {fmt.date(tr.departureDate)}</span>
                      <span className="font-medium text-ink-soft">{days === 0 ? t("overview.departsToday") : t("overview.inDays", { n: fmt.number(days) })}</span>
                    </div>
                    <Progress className="mt-2" value={(used / tr.capacity) * 100} tone={used >= tr.capacity ? "ok" : "info"} />
                    <p className="mt-1 text-[11px] text-muted">{t("overview.capacityUsed", { used: fmt.number(used), cap: fmt.number(tr.capacity) })}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={t("overview.recentBookings")} action={<Link href="/admin/bookings" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <tbody>
                {recentBookings.map((b) => {
                  const c = lk.customer.get(b.customerId);
                  const money = bookingMoney(state, b);
                  return (
                    <tr key={b.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/60">
                      <td className="px-5 py-3"><Link href={`/admin/bookings/${b.id}`} className="font-mono text-[13px] font-semibold text-blue-brand hover:underline" dir="ltr">{b.ref}</Link><p className="text-xs text-muted">{fmt.relative(b.createdAt)}</p></td>
                      <td className="px-3 py-3"><PersonCell name={c ? nm(c) : "—"} sub={tx(lk.pkg.get(b.packageId)?.name)} /></td>
                      <td className="px-3 py-3 text-end tabular">{showFinance ? fmt.money(money.gross) : fmt.number(money.travelers)}</td>
                      <td className="px-5 py-3 text-end"><BookingStatusBadge status={b.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title={t("overview.pendingDocs")} action={<Badge tone="warn">{fmt.number(pendingDocs.length)}</Badge>} />
            <ul className="divide-y divide-line">
              {pendingDocs.length === 0 && <EmptyState compact icon={FileText} title={t("shell.noNotifications")} />}
              {pendingDocs.slice(0, 4).map((d) => {
                const tr = d.travelerId ? lk.traveler.get(d.travelerId) : undefined;
                return (
                  <li key={d.id}>
                    <Link href={`/admin/documents?doc=${d.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-canvas/70">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium">{tr ? nm(tr) : "—"}</span>
                        <span className="block text-xs text-muted">{td(`enums.docType.${d.type}`)} · {fmt.relative(d.uploadedAt)}</span>
                      </span>
                      <DocStatusBadge status={d.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <CardHeader title={t("overview.recentCustomers")} action={can("customers.view") && <Link href="/admin/customers" className="text-xs font-medium text-blue-brand hover:underline">{t("common.viewAll")}</Link>} />
            <ul className="divide-y divide-line">
              {recentCustomers.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <PersonCell name={nm(c)} sub={td(`enums.customerSource.${c.source}`)} href={can("customers.view") ? `/admin/customers/${c.id}` : undefined} />
                  <span className="shrink-0 text-xs text-muted">{fmt.relative(c.registeredAt)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
