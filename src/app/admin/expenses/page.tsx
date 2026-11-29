"use client";
import * as React from "react";
import { toast } from "sonner";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { downloadCsv, sum, todayIso } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/misc";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, RequirePerm, useActorName, useLookups } from "@/components/admin/common";
import { CHART, RankBars } from "@/components/admin/charts";
import type { Expense, ExpenseCategory, PaymentMethod } from "@/lib/types";

const CATS: ExpenseCategory[] = ["hotel", "airline", "transport", "operational", "marketing", "other"];

export default function ExpensesPage() {
  return (
    <RequirePerm perm="expenses.view">
      <Expenses />
    </RequirePerm>
  );
}

function Expenses() {
  const { t, td, tx, fmt } = useI18n();
  const state = useData();
  const deleteExpense = useData((s) => s.deleteExpense);
  const { can } = usePermissions();
  const lk = useLookups();
  const actor = useActorName();
  const [cat, setCat] = React.useState<ExpenseCategory | "">("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [edit, setEdit] = React.useState<Expense | null | undefined>(undefined);
  const [del, setDel] = React.useState<Expense | null>(null);
  const manage = can("expenses.manage");
  const rows = state.expenses.filter((e) => (!cat || e.category === cat) && (!from || e.date >= from) && (!to || e.date <= to));
  const total = sum(rows, (e) => e.amount);
  const byCat = CATS.map((c) => ({ c, v: sum(rows.filter((e) => e.category === c), (e) => e.amount) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);

  const columns: Column<Expense>[] = [
    { key: "date", header: t("common.date"), sortValue: (e) => e.date, cell: (e) => <span className="whitespace-nowrap text-[13px]">{fmt.date(e.date)}</span> },
    { key: "cat", header: t("common.category"), sortValue: (e) => e.category, cell: (e) => <span className="text-[13px]">{td(`enums.expenseCategory.${e.category}`)}</span> },
    { key: "vendor", header: t("expensesAdmin.vendor"), sortValue: (e) => e.vendor, cell: (e) => <div><p className="text-[13px] font-medium">{e.vendor}</p><p className="max-w-[280px] truncate text-xs text-muted">{e.description}</p></div> },
    { key: "link", header: t("expensesAdmin.linkedTrip"), cell: (e) => <div className="text-xs">{e.tripId && <p className="font-mono">{lk.trip.get(e.tripId)?.code}</p>}{e.packageId && <p className="max-w-[180px] truncate text-muted">{tx(lk.pkg.get(e.packageId)?.name)}</p>}{!e.tripId && !e.packageId && "—"}</div> },
    { key: "method", header: t("paymentsAdmin.method"), cell: (e) => <span className="text-[13px]">{td(`enums.paymentMethod.${e.method}`)}</span> },
    { key: "amount", header: t("common.amount"), align: "end", sortValue: (e) => e.amount, cell: (e) => <span className="font-semibold">{fmt.money(e.amount)}</span> },
    { key: "by", header: t("paymentsAdmin.recordedBy"), cell: (e) => <span className="text-xs text-muted">{actor(e.recordedBy)}</span> },
    ...(manage ? [{ key: "act", header: "", cell: (e: Expense) => <div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" onClick={() => setEdit(e)} aria-label={t("common.edit")}><Pencil /></Button><Button variant="ghost" size="icon-sm" className="text-bad" onClick={() => setDel(e)} aria-label={t("common.delete")}><Trash2 /></Button></div> }] : []),
  ];

  return (
    <>
      <PageHeader
        title={t("expensesAdmin.title")}
        description={t("expensesAdmin.sub")}
        actions={
          <>
            <Button variant="outline" onClick={() => downloadCsv(`silkroad-expenses-${todayIso()}.csv`, [[t("common.date"), t("common.category"), t("expensesAdmin.vendor"), t("common.description"), t("common.amount")], ...rows.map((e) => [e.date, td(`enums.expenseCategory.${e.category}`), e.vendor, e.description, e.amount])])}><Download /> {t("common.exportCsv")}</Button>
            {manage && <Button onClick={() => setEdit(null)}><Plus /> {t("expensesAdmin.new")}</Button>}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <DataTable
          rows={rows}
          columns={columns}
          getRowId={(e) => e.id}
          searchText={(e) => `${e.vendor} ${e.description}`}
          initialSort={{ key: "date", dir: "desc" }}
          toolbar={
            <>
              <Select value={cat} onChange={(e) => setCat(e.target.value as ExpenseCategory | "")} className="w-44"><option value="">{t("expensesAdmin.allCategories")}</option>{CATS.map((c) => <option key={c} value={c}>{td(`enums.expenseCategory.${c}`)}</option>)}</Select>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-[150px]" aria-label={t("common.from")} />
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-[150px]" aria-label={t("common.to")} />
            </>
          }
        />
        <Card className="h-fit">
          <CardHeader title={t("expensesAdmin.byCategory")} description={`${t("common.total")}: ${fmt.money(total)}`} />
          <CardBody>
            <RankBars color={CHART[2]} items={byCat.map((x) => ({ label: td(`enums.expenseCategory.${x.c}`), value: x.v, sub: fmt.percent((x.v / Math.max(1, total)) * 100) }))} format={(v) => fmt.moneyCompact(v)} />
          </CardBody>
        </Card>
      </div>
      <ExpenseDialog expense={edit} onClose={() => setEdit(undefined)} />
      <ConfirmDialog open={!!del} onOpenChange={(v) => !v && setDel(null)} title={t("common.confirmDelete")} description={t("common.irreversible")} confirmLabel={t("common.yesDelete")} onConfirm={() => { deleteExpense(del!.id); toast.success(t("expensesAdmin.deleted")); setDel(null); }} />
    </>
  );
}

function ExpenseDialog(props: { expense: Expense | null | undefined; onClose: () => void }) {
  return props.expense !== undefined ? <ExpenseDialogBody key={props.expense?.id ?? "new"} {...props} /> : null;
}

function ExpenseDialogBody({ expense, onClose }: { expense: Expense | null | undefined; onClose: () => void }) {
  const { t, td, tx } = useI18n();
  const state = useData();
  const saveExpense = useData((s) => s.saveExpense);
  const blank: Omit<Expense, "id" | "recordedBy"> = { category: "operational", amount: 0, date: todayIso(), vendor: "", description: "", packageId: undefined, tripId: undefined, method: "bank_transfer" };
  const [e, setE] = React.useState<Omit<Expense, "id" | "recordedBy">>(() => (expense ? { category: expense.category, amount: expense.amount, date: expense.date, vendor: expense.vendor, description: expense.description, packageId: expense.packageId, tripId: expense.tripId, method: expense.method } : blank));
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const submit = () => {
    const x: Record<string, string> = {};
    if (!(e.amount > 0)) x.amount = t("validation.positive");
    if (e.vendor.trim().length < 2) x.vendor = t("validation.required");
    if (!e.date) x.date = t("validation.required");
    setErrs(x);
    if (Object.keys(x).length) return;
    const trip = e.tripId ? state.trips.find((tr) => tr.id === e.tripId) : undefined;
    saveExpense({ ...e, packageId: e.packageId ?? trip?.packageId }, expense?.id);
    toast.success(t("expensesAdmin.saved"));
    onClose();
  };
  return (
    <Dialog open={expense !== undefined} onOpenChange={(v) => !v && onClose()} title={expense ? t("expensesAdmin.edit") : t("expensesAdmin.new")} footer={<><Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button><Button onClick={submit}>{t("common.save")}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("common.category")} required><Select value={e.category} onChange={(ev) => setE({ ...e, category: ev.target.value as ExpenseCategory })}>{CATS.map((c) => <option key={c} value={c}>{td(`enums.expenseCategory.${c}`)}</option>)}</Select></Field>
        <Field label={t("common.amount")} error={errs.amount} required><Input type="number" min={0} dir="ltr" value={e.amount || ""} onChange={(ev) => setE({ ...e, amount: Number(ev.target.value) })} aria-invalid={!!errs.amount} /></Field>
        <Field label={t("common.date")} error={errs.date} required><Input type="date" value={e.date} onChange={(ev) => setE({ ...e, date: ev.target.value })} /></Field>
        <Field label={t("paymentsAdmin.method")}><Select value={e.method} onChange={(ev) => setE({ ...e, method: ev.target.value as PaymentMethod })}>{(["cash", "bank_transfer", "card", "wallet"] as const).map((m) => <option key={m} value={m}>{td(`enums.paymentMethod.${m}`)}</option>)}</Select></Field>
        <Field label={t("expensesAdmin.vendor")} error={errs.vendor} required className="sm:col-span-2"><Input value={e.vendor} onChange={(ev) => setE({ ...e, vendor: ev.target.value })} aria-invalid={!!errs.vendor} /></Field>
        <Field label={t("expensesAdmin.linkedTrip")}><Select value={e.tripId ?? ""} onChange={(ev) => setE({ ...e, tripId: ev.target.value || undefined })}><option value="">{t("common.none")}</option>{state.trips.map((x) => <option key={x.id} value={x.id}>{x.code}</option>)}</Select></Field>
        <Field label={t("expensesAdmin.linkedPackage")}><Select value={e.packageId ?? ""} onChange={(ev) => setE({ ...e, packageId: ev.target.value || undefined })}><option value="">{t("common.none")}</option>{state.packages.map((p) => <option key={p.id} value={p.id}>{tx(p.name)}</option>)}</Select></Field>
        <Field label={t("common.description")} className="sm:col-span-2"><Textarea rows={2} value={e.description} onChange={(ev) => setE({ ...e, description: ev.target.value })} /></Field>
      </div>
    </Dialog>
  );
}
