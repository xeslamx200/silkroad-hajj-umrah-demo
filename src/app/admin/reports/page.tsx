"use client";
import * as React from "react";
import Link from "next/link";
import { Banknote, Download, Landmark, Receipt, Scale, TrendingUp, Clock, Printer } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { bookingMoney, financeSummary, inRange, lastNMonths, monthKey } from "@/lib/business";
import { addDays, daysBetween, downloadCsv, sum, todayIso, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { Card, CardBody, CardHeader, Progress } from "@/components/ui/misc";
import { KpiCard, PageHeader, PersonCell, RequirePerm, useLookups } from "@/components/admin/common";
import { CHART, Legend, MonthlyLines, RankBars } from "@/components/admin/charts";
import { BookingStatusBadge } from "@/components/status";
import type { ExpenseCategory, PaymentMethod } from "@/lib/types";

type Period = "last30" | "last90" | "ytd" | "last12" | "allTime";

export default function ReportsPage() {
  return (
    <RequirePerm perm="reports.view">
      <Reports />
    </RequirePerm>
  );
}

function Reports() {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const lk = useLookups();
  const [period, setPeriod] = React.useState<Period>("last12");
  const today = todayIso();
  const from = period === "last30" ? addDays(today, -30) : period === "last90" ? addDays(today, -90) : period === "ytd" ? `${today.slice(0, 4)}-01-01` : period === "last12" ? `${lastNMonths(12)[0]}-01` : undefined;
  const fin = financeSummary(state, from, today);
  const months = period === "last30" ? lastNMonths(2) : period === "last90" ? lastNMonths(4) : period === "ytd" ? lastNMonths(Number(today.slice(5, 7))) : lastNMonths(period === "allTime" ? 14 : 12);

  const series = months.map((m) => ({
    month: m,
    booked: sum(state.bookings.filter((b) => monthKey(b.createdAt) === m), (b) => bookingMoney(state, b).gross),
    collected: sum(state.payments.filter((p) => p.status === "completed" && monthKey(p.date) === m), (p) => (p.kind === "refund" ? -p.amount : p.amount)),
    expenses: sum(state.expenses.filter((e) => monthKey(e.date) === m), (e) => e.amount),
  }));

  const periodBookings = state.bookings.filter((b) => inRange(b.createdAt, from, today));
  const byPackage = state.packages
    .map((p) => {
      const bks = state.bookings.filter((b) => b.packageId === p.id && b.status !== "cancelled");
      const revenue = sum(bks, (b) => bookingMoney(state, b).gross);
      const collected = sum(bks, (b) => bookingMoney(state, b).paid);
      const tripIds = new Set(state.trips.filter((x) => x.packageId === p.id).map((x) => x.id));
      const costs = sum(state.expenses.filter((e) => e.packageId === p.id || (e.tripId && tripIds.has(e.tripId))), (e) => e.amount);
      const periodRevenue = sum(periodBookings.filter((b) => b.packageId === p.id), (b) => bookingMoney(state, b).gross);
      return { p, revenue, collected, costs, profit: revenue - costs, margin: revenue ? ((revenue - costs) / revenue) * 100 : 0, periodRevenue, n: bks.length };
    })
    .filter((x) => x.revenue > 0 || x.costs > 0)
    .sort((a, b) => b.revenue - a.revenue);

  const outstanding = state.bookings
    .filter((b) => b.status !== "cancelled")
    .map((b) => ({ b, m: bookingMoney(state, b) }))
    .filter((x) => x.m.remaining > 0)
    .sort((a, b) => a.b.departureDate.localeCompare(b.b.departureDate));

  const periodPayments = state.payments.filter((p) => p.status === "completed" && p.kind !== "refund" && inRange(p.date, from, today));
  const byMethod = (["bank_transfer", "cash", "card", "wallet"] as PaymentMethod[]).map((m) => ({ m, v: sum(periodPayments.filter((p) => p.method === m), (p) => p.amount), n: periodPayments.filter((p) => p.method === m).length }));
  const periodExpenses = state.expenses.filter((e) => inRange(e.date, from, today));
  const byCat = (["hotel", "airline", "transport", "operational", "marketing", "other"] as ExpenseCategory[]).map((c) => ({ c, v: sum(periodExpenses.filter((e) => e.category === c), (e) => e.amount) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const liveTotal = sum(state.bookings.filter((b) => b.status !== "cancelled"), (b) => bookingMoney(state, b).gross);
  const livePaid = sum(state.bookings.filter((b) => b.status !== "cancelled"), (b) => bookingMoney(state, b).paid);

  const exportReport = () => {
    downloadCsv(`silkroad-financial-report-${today}.csv`, [
      [t("finance.title"), t(`finance.${period}`)],
      [t("finance.totalRevenue"), fin.revenue], [t("finance.collected"), fin.collected], [t("finance.outstanding"), fin.outstanding], [t("finance.expenses"), fin.expenses], [t("finance.netProfit"), fin.net], [t("finance.pending"), fin.pending],
      [],
      [t("common.month"), t("overview.bookedValue"), t("overview.collectedValue"), t("finance.expenses")],
      ...series.map((s) => [s.month, s.booked, s.collected, s.expenses]),
      [],
      [t("bookings.package"), t("finance.totalRevenue"), t("finance.costs"), t("finance.profit"), t("finance.margin")],
      ...byPackage.map((x) => [tx(x.p.name), x.revenue, x.costs, x.profit, `${x.margin.toFixed(1)}%`]),
      [],
      [t("bookings.ref"), t("bookings.customer"), t("bookings.departure"), t("bookings.total"), t("bookings.paid"), t("bookings.remaining")],
      ...outstanding.map(({ b, m }) => [b.ref, nm(lk.customer.get(b.customerId)), b.departureDate, m.gross, m.paid, m.remaining]),
    ]);
  };

  return (
    <>
      <PageHeader
        title={t("finance.title")}
        description={t("finance.sub")}
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()}><Printer /> {t("common.print")}</Button>
            <Button variant="outline" onClick={exportReport}><Download /> {t("finance.exportReport")}</Button>
          </>
        }
      />
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented value={period} onChange={setPeriod} options={(["last30", "last90", "ytd", "last12", "allTime"] as const).map((p) => ({ value: p, label: t(`finance.${p}`) }))} />
        <p className="text-xs text-muted">{t("finance.currencyNote", { currency: state.settings.currency })}</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label={t("finance.totalRevenue")} value={fmt.moneyCompact(fin.revenue)} hint={t("finance.revenueHint")} icon={TrendingUp} accent="blue" />
        <KpiCard label={t("finance.collected")} value={fmt.moneyCompact(fin.collected)} hint={`${t("finance.pending")}: ${fmt.moneyCompact(fin.pending)}`} icon={Banknote} accent="green" />
        <KpiCard label={t("finance.outstanding")} value={fmt.moneyCompact(fin.outstanding)} hint={t("finance.outstandingHint")} icon={Scale} accent="red" />
        <KpiCard label={t("finance.expenses")} value={fmt.moneyCompact(fin.expenses)} icon={Receipt} accent="orange" />
        <KpiCard label={t("finance.netProfit")} value={<span className={fin.net >= 0 ? "text-ok" : "text-bad"}>{fmt.moneyCompact(fin.net)}</span>} hint={t("finance.netHint")} icon={Landmark} accent="navy" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title={t("finance.revenueByMonth")} />
          <CardBody>
            <Legend items={[{ color: CHART[0], label: t("overview.bookedValue") }, { color: CHART[1], label: t("overview.collectedValue") }, { color: CHART[2], label: t("finance.expenses") }]} />
            <div className="mt-3">
              <MonthlyLines data={series} series={[{ key: "booked", label: t("overview.bookedValue"), color: CHART[0] }, { key: "collected", label: t("overview.collectedValue"), color: CHART[1] }, { key: "expenses", label: t("finance.expenses"), color: CHART[2] }]} height={280} />
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t("finance.revenueByPackage")} />
          <CardBody>
            <RankBars items={byPackage.filter((x) => x.periodRevenue > 0).slice(0, 8).map((x) => ({ label: tx(x.p.name), value: x.periodRevenue, sub: `${fmt.number(x.n)} ${t("modules.bookings")}` }))} format={(v) => fmt.moneyCompact(v)} />
            {byPackage.every((x) => x.periodRevenue === 0) && <p className="text-sm text-muted">{t("common.noData")}</p>}
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={t("finance.collection")} description={`${t("finance.collectionRate")}: ${fmt.percent(liveTotal ? (livePaid / liveTotal) * 100 : 0)}`} />
          <CardBody>
            <Progress value={liveTotal ? (livePaid / liveTotal) * 100 : 0} tone="ok" className="mb-5 h-2" />
            <RankBars color={CHART[3]} items={byMethod.map((x) => ({ label: td(`enums.paymentMethod.${x.m}`), value: x.v, sub: `${fmt.number(x.n)} ${t("modules.payments")}` }))} format={(v) => fmt.moneyCompact(v)} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t("finance.expensesByCategory")} description={`${t("common.total")}: ${fmt.money(fin.expenses)}`} />
          <CardBody>
            {byCat.length ? <RankBars color={CHART[2]} items={byCat.map((x) => ({ label: td(`enums.expenseCategory.${x.c}`), value: x.v, sub: fmt.percent((x.v / Math.max(1, fin.expenses)) * 100) }))} format={(v) => fmt.moneyCompact(v)} /> : <p className="text-sm text-muted">{t("common.noData")}</p>}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title={t("finance.profitability")} description={t("finance.profitabilityHint")} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
              <th className="px-5 py-2.5 text-start font-semibold">{t("bookings.package")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("finance.totalRevenue")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("finance.collected")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("finance.costs")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("finance.profit")}</th>
              <th className="px-5 py-2.5 text-start font-semibold">{t("finance.margin")}</th>
            </tr></thead>
            <tbody>
              {byPackage.map((x) => (
                <tr key={x.p.id} className="border-b border-line/70 last:border-0">
                  <td className="px-5 py-3 font-medium">{tx(x.p.name)}</td>
                  <td className="px-3 py-3 text-end tabular">{fmt.money(x.revenue)}</td>
                  <td className="px-3 py-3 text-end tabular text-ok">{fmt.money(x.collected)}</td>
                  <td className="px-3 py-3 text-end tabular">{fmt.money(x.costs)}</td>
                  <td className={cn("px-3 py-3 text-end font-semibold tabular", x.profit < 0 && "text-bad")}>{fmt.money(x.profit)}</td>
                  <td className="px-5 py-3"><div className="flex items-center gap-2"><Progress value={Math.max(0, x.margin)} className="w-20" tone={x.margin < 10 ? "warn" : "ok"} /><span className="text-xs tabular" dir="ltr">{fmt.percent(x.margin)}</span></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6" id="outstanding">
        <CardHeader title={t("finance.outstandingBalances")} description={`${fmt.number(outstanding.length)} · ${fmt.money(sum(outstanding, (x) => x.m.remaining))}`} icon={Clock} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
              <th className="px-5 py-2.5 text-start font-semibold">{t("bookings.ref")}</th>
              <th className="px-3 py-2.5 text-start font-semibold">{t("bookings.customer")}</th>
              <th className="px-3 py-2.5 text-start font-semibold">{t("bookings.departure")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("bookings.total")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("bookings.paid")}</th>
              <th className="px-3 py-2.5 text-end font-semibold">{t("bookings.remaining")}</th>
              <th className="px-3 py-2.5 text-start font-semibold">{t("finance.collectionRate")}</th>
              <th className="px-5 py-2.5 text-start font-semibold">{t("common.status")}</th>
            </tr></thead>
            <tbody>
              {outstanding.map(({ b, m }) => {
                const days = daysBetween(today, b.departureDate);
                return (
                  <tr key={b.id} className="border-b border-line/70 last:border-0">
                    <td className="px-5 py-3"><Link href={`/admin/bookings/${b.id}`} className="font-mono text-xs font-semibold text-blue-brand hover:underline" dir="ltr">{b.ref}</Link></td>
                    <td className="px-3 py-3"><PersonCell name={nm(lk.customer.get(b.customerId))} /></td>
                    <td className="px-3 py-3 text-[13px]">{fmt.date(b.departureDate)}<span className={cn("block text-xs", days < 30 ? "font-medium text-bad" : "text-muted")}>{days >= 0 ? t("overview.inDays", { n: fmt.number(days) }) : "—"}</span></td>
                    <td className="px-3 py-3 text-end tabular">{fmt.money(m.gross)}</td>
                    <td className="px-3 py-3 text-end tabular text-ok">{fmt.money(m.paid)}</td>
                    <td className="px-3 py-3 text-end font-semibold tabular text-bad">{fmt.money(m.remaining)}</td>
                    <td className="px-3 py-3"><Progress value={m.gross ? (m.paid / m.gross) * 100 : 0} className="w-20" /></td>
                    <td className="px-5 py-3"><BookingStatusBadge status={b.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
