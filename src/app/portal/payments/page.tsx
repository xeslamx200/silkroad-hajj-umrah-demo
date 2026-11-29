"use client";
import Link from "next/link";
import { Wallet, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { bookingMoney } from "@/lib/business";
import { sum, cn } from "@/lib/utils";
import { Card, CardBody, CardHeader, EmptyState, Progress } from "@/components/ui/misc";
import { KpiCard } from "@/components/admin/common";
import { PaymentStatusBadge } from "@/components/status";

export default function PortalPayments() {
  const { t, td, tx, fmt } = useI18n();
  const me = useCustomerSession()!;
  const state = useData();
  const bookings = state.bookings.filter((b) => b.customerId === me.id);
  const live = bookings.filter((b) => b.status !== "cancelled");
  const payments = state.payments.filter((p) => p.customerId === me.id).sort((a, b) => b.date.localeCompare(a.date));
  const total = sum(live, (b) => bookingMoney(state, b).gross);
  const paid = sum(live, (b) => bookingMoney(state, b).paid);
  const outstanding = sum(live, (b) => bookingMoney(state, b).remaining);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">{t("portal.paymentsTitle")}</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label={t("portal.totalAmount")} value={fmt.money(total)} icon={Wallet} accent="blue" />
        <KpiCard label={t("portal.paid")} value={<span className="text-ok">{fmt.money(paid)}</span>} accent="green" />
        <KpiCard label={t("portal.outstanding")} value={<span className={outstanding ? "text-bad" : ""}>{fmt.money(outstanding)}</span>} accent="red" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title={t("portal.receipts")} />
          {payments.length === 0 ? <EmptyState compact icon={Wallet} title={t("common.noData")} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
                  <th className="px-4 py-2.5 text-start font-semibold">{t("paymentsAdmin.receipt")}</th>
                  <th className="px-3 py-2.5 text-start font-semibold">{t("common.date")}</th>
                  <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.booking")}</th>
                  <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.kind")}</th>
                  <th className="px-3 py-2.5 text-end font-semibold">{t("common.amount")}</th>
                  <th className="px-4 py-2.5 text-start font-semibold">{t("common.status")}</th>
                </tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-line/70 last:border-0">
                      <td className="px-4 py-3 font-mono text-xs" dir="ltr">{p.receiptNo}</td>
                      <td className="px-3 py-3 text-[13px]">{fmt.date(p.date)}</td>
                      <td className="px-3 py-3"><Link href={`/portal/bookings/${p.bookingId}`} className="font-mono text-xs text-blue-brand hover:underline" dir="ltr">{state.bookings.find((b) => b.id === p.bookingId)?.ref}</Link></td>
                      <td className="px-3 py-3 text-[13px]">{td(`enums.paymentKind.${p.kind}`)} · {td(`enums.paymentMethod.${p.method}`)}</td>
                      <td className={cn("px-3 py-3 text-end font-semibold tabular", p.kind === "refund" && "text-bad")}>{p.kind === "refund" ? "−" : ""}{fmt.money(p.amount)}</td>
                      <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="space-y-4">
          {live.map((b) => {
            const m = bookingMoney(state, b);
            return (
              <Card key={b.id}>
                <CardBody className="space-y-2">
                  <p className="text-sm font-semibold">{tx(state.packages.find((p) => p.id === b.packageId)?.name)}</p>
                  <p className="font-mono text-xs text-muted" dir="ltr">{b.ref}</p>
                  <Progress value={m.gross ? (m.paid / m.gross) * 100 : 0} tone="ok" />
                  <div className="flex justify-between text-xs"><span className="text-ok">{fmt.money(m.paid)}</span><span className={m.remaining ? "font-semibold text-bad" : "text-muted"}>{fmt.money(m.remaining)}</span></div>
                </CardBody>
              </Card>
            );
          })}
          <Card>
            <CardBody className="text-xs leading-relaxed text-ink-soft">
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-ink"><Info className="size-4 text-blue-brand" />{t("portal.payInstructions")}</p>
              {t("portal.payInstructionsText")}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
