"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Clock, CreditCard, Download, MoreHorizontal, Printer, RotateCcw, XCircle, Banknote } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { bookingMoney } from "@/lib/business";
import { downloadCsv, sum } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Dropdown, DropdownItem } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { DataTable, type Column } from "@/components/ui/data-table";
import { KpiCard, PageHeader, PersonCell, RequirePerm, useActorName, useLookups } from "@/components/admin/common";
import { PaymentStatusBadge } from "@/components/status";
import { PaymentDialog } from "@/components/admin/dialogs/payment-dialog";
import { Logo } from "@/components/brand/logo";
import type { Payment } from "@/lib/types";

export default function PaymentsPage() {
  return (
    <RequirePerm perm="payments.view">
      <React.Suspense fallback={null}>
        <Payments />
      </React.Suspense>
    </RequirePerm>
  );
}

function Payments() {
  const { t, td, nm, fmt } = useI18n();
  const params = useSearchParams();
  const state = useData();
  const setPaymentStatus = useData((s) => s.setPaymentStatus);
  const { can } = usePermissions();
  const lk = useLookups();
  const actor = useActorName();
  const [status, setStatus] = React.useState(params.get("status") ?? "");
  const [method, setMethod] = React.useState("");
  const [kind, setKind] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [record, setRecord] = React.useState(false);
  const [receipt, setReceipt] = React.useState<Payment | null>(null);
  const manage = can("payments.manage");

  const rows = state.payments.filter((p) => (!status || p.status === status) && (!method || p.method === method) && (!kind || p.kind === kind) && (!from || p.date >= from) && (!to || p.date <= to));
  const collected = sum(rows.filter((p) => p.status === "completed" && p.kind !== "refund"), (p) => p.amount);
  const refunds = sum(rows.filter((p) => p.status === "completed" && p.kind === "refund"), (p) => p.amount);
  const pending = sum(rows.filter((p) => p.status === "pending"), (p) => p.amount);

  const columns: Column<Payment>[] = [
    { key: "receipt", header: t("paymentsAdmin.receipt"), sortValue: (p) => p.receiptNo, cell: (p) => <span className="font-mono text-xs font-semibold" dir="ltr">{p.receiptNo}</span> },
    { key: "date", header: t("common.date"), sortValue: (p) => p.date, cell: (p) => <span className="whitespace-nowrap text-[13px]">{fmt.date(p.date)}</span> },
    { key: "customer", header: t("bookings.customer"), sortValue: (p) => nm(lk.customer.get(p.customerId)), cell: (p) => <PersonCell name={nm(lk.customer.get(p.customerId))} /> },
    { key: "booking", header: t("paymentsAdmin.booking"), sortValue: (p) => lk.booking.get(p.bookingId)?.ref ?? "", cell: (p) => <Link href={`/admin/bookings/${p.bookingId}`} className="font-mono text-xs text-blue-brand hover:underline" dir="ltr">{lk.booking.get(p.bookingId)?.ref}</Link> },
    { key: "kind", header: t("paymentsAdmin.kind"), sortValue: (p) => p.kind, cell: (p) => <span className="text-[13px]">{td(`enums.paymentKind.${p.kind}`)}</span> },
    { key: "method", header: t("paymentsAdmin.method"), sortValue: (p) => p.method, cell: (p) => <div className="text-[13px]">{td(`enums.paymentMethod.${p.method}`)}<p className="font-mono text-[11px] text-muted" dir="ltr">{p.txRef}</p></div> },
    { key: "amount", header: t("common.amount"), align: "end", sortValue: (p) => (p.kind === "refund" ? -p.amount : p.amount), cell: (p) => <span className={p.kind === "refund" ? "font-semibold text-bad" : "font-semibold"}>{p.kind === "refund" ? "−" : ""}{fmt.money(p.amount)}</span> },
    { key: "status", header: t("common.status"), sortValue: (p) => p.status, cell: (p) => <PaymentStatusBadge status={p.status} /> },
    { key: "by", header: t("paymentsAdmin.recordedBy"), cell: (p) => <span className="text-xs text-muted">{actor(p.recordedBy)}</span> },
    {
      key: "act", header: "", cell: (p) => (
        <Dropdown trigger={<Button variant="ghost" size="icon-sm" aria-label={t("common.actions")}><MoreHorizontal /></Button>}>
          <DropdownItem icon={Printer} onSelect={() => setReceipt(p)}>{t("paymentsAdmin.printReceipt")}</DropdownItem>
          {manage && p.status === "pending" && (
            <>
              <DropdownItem icon={CheckCircle2} onSelect={() => { setPaymentStatus(p.id, "completed"); toast.success(t("paymentsAdmin.confirmedToast")); }}>{t("paymentsAdmin.markCompleted")}</DropdownItem>
              <DropdownItem icon={XCircle} tone="danger" onSelect={() => { setPaymentStatus(p.id, "failed"); toast.success(t("common.success")); }}>{t("paymentsAdmin.markFailed")}</DropdownItem>
            </>
          )}
        </Dropdown>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("paymentsAdmin.title")}
        description={t("paymentsAdmin.sub")}
        actions={
          <>
            <Button variant="outline" onClick={() => downloadCsv(`silkroad-payments-${new Date().toISOString().slice(0, 10)}.csv`, [
              [t("paymentsAdmin.receipt"), t("common.date"), t("bookings.customer"), t("paymentsAdmin.booking"), t("paymentsAdmin.kind"), t("paymentsAdmin.method"), t("paymentsAdmin.txRef"), t("common.amount"), t("common.status")],
              ...rows.map((p) => [p.receiptNo, p.date, nm(lk.customer.get(p.customerId)), lk.booking.get(p.bookingId)?.ref ?? "", td(`enums.paymentKind.${p.kind}`), td(`enums.paymentMethod.${p.method}`), p.txRef, p.kind === "refund" ? -p.amount : p.amount, td(`enums.paymentStatus.${p.status}`)]),
            ])}><Download /> {t("common.exportCsv")}</Button>
            {manage && <Button onClick={() => setRecord(true)}><CreditCard /> {t("paymentsAdmin.record")}</Button>}
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label={t("finance.collected")} value={fmt.money(collected - refunds)} hint={t("finance.collectedHint")} icon={Banknote} accent="green" />
        <KpiCard label={t("finance.pending")} value={fmt.money(pending)} hint={t("paymentsAdmin.pendingNote")} icon={Clock} accent="orange" />
        <KpiCard label={t("enums.paymentKind.refund")} value={fmt.money(refunds)} icon={RotateCcw} accent="red" />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(p) => p.id}
        searchText={(p) => `${p.receiptNo} ${p.txRef} ${lk.booking.get(p.bookingId)?.ref} ${lk.customer.get(p.customerId)?.nameEn} ${lk.customer.get(p.customerId)?.nameAr}`}
        initialSort={{ key: "date", dir: "desc" }}
        toolbar={
          <>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36"><option value="">{t("bookings.allStatuses")}</option>{(["completed", "pending", "failed"] as const).map((x) => <option key={x} value={x}>{td(`enums.paymentStatus.${x}`)}</option>)}</Select>
            <Select value={method} onChange={(e) => setMethod(e.target.value)} className="w-40"><option value="">{t("paymentsAdmin.allMethods")}</option>{(["cash", "bank_transfer", "card", "wallet"] as const).map((x) => <option key={x} value={x}>{td(`enums.paymentMethod.${x}`)}</option>)}</Select>
            <Select value={kind} onChange={(e) => setKind(e.target.value)} className="w-36"><option value="">{t("paymentsAdmin.allKinds")}</option>{(["deposit", "installment", "full", "refund"] as const).map((x) => <option key={x} value={x}>{td(`enums.paymentKind.${x}`)}</option>)}</Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-[150px]" aria-label={t("common.from")} />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-[150px]" aria-label={t("common.to")} />
          </>
        }
      />
      <PaymentDialog open={record} onOpenChange={setRecord} />
      <ReceiptDialog payment={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}

function ReceiptDialog({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const lk = useLookups();
  if (!payment) return null;
  const b = lk.booking.get(payment.bookingId)!;
  const c = lk.customer.get(payment.customerId);
  const m = bookingMoney(state, b);
  return (
    <Dialog open={!!payment} onOpenChange={(v) => !v && onClose()} title={t("paymentsAdmin.receiptTitle")} footer={<Button onClick={() => window.print()}><Printer /> {t("common.print")}</Button>}>
      <div className="print-area rounded-lg border border-line p-6">
        <div className="flex items-start justify-between border-b border-line pb-4">
          <Logo variant="light" height={64} />
          <div className="text-end text-sm">
            <p className="text-lg font-bold">{t("paymentsAdmin.receiptTitle")}</p>
            <p className="font-mono" dir="ltr">{payment.receiptNo}</p>
            <p className="text-muted">{fmt.date(payment.date)}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-muted">{t("bookings.customer")}</dt><dd className="font-medium">{nm(c)}</dd></div>
          <div><dt className="text-xs text-muted">{t("paymentsAdmin.booking")}</dt><dd className="font-mono" dir="ltr">{b.ref}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-muted">{t("bookings.package")}</dt><dd>{tx(lk.pkg.get(b.packageId)?.name)}</dd></div>
          <div><dt className="text-xs text-muted">{t("paymentsAdmin.kind")}</dt><dd>{td(`enums.paymentKind.${payment.kind}`)}</dd></div>
          <div><dt className="text-xs text-muted">{t("paymentsAdmin.method")}</dt><dd>{td(`enums.paymentMethod.${payment.method}`)} · <span className="font-mono text-xs" dir="ltr">{payment.txRef}</span></dd></div>
        </dl>
        <div className="mt-5 flex items-center justify-between rounded-lg bg-navy-50 px-4 py-3">
          <span className="font-semibold">{t("common.amount")}</span>
          <span className="text-2xl font-bold tabular">{fmt.money(payment.amount)}</span>
        </div>
        <div className="mt-3 flex justify-between text-sm"><span className="text-muted">{t("bookings.remaining")}</span><span className="font-semibold tabular">{fmt.money(m.remaining)}</span></div>
        <div className="mt-2 flex justify-between text-sm"><span className="text-muted">{t("common.status")}</span><PaymentStatusBadge status={payment.status} /></div>
        <p className="mt-6 text-center text-[11px] text-muted">{t("footer.demoNotice")}</p>
      </div>
    </Dialog>
  );
}
