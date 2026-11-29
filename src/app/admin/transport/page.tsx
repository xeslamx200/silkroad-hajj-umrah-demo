"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, BusFront, Pencil, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, RequirePerm, useLookups } from "@/components/admin/common";
import type { TransportRun } from "@/lib/types";

export default function TransportPage() {
  return (
    <RequirePerm perm="transport.view">
      <Transport />
    </RequirePerm>
  );
}

function Transport() {
  const { t, td, tx, fmt, locale } = useI18n();
  const state = useData();
  const deleteTransport = useData((s) => s.deleteTransport);
  const { can } = usePermissions();
  const lk = useLookups();
  const [edit, setEdit] = React.useState<TransportRun | null | undefined>(undefined);
  const [del, setDel] = React.useState<TransportRun | null>(null);
  const groupSize = (r: TransportRun) => (r.tripId ? state.travelers.filter((x) => x.tripId === r.tripId).length : 0);

  const columns: Column<TransportRun>[] = [
    { key: "when", header: t("transportAdmin.departAt"), sortValue: (r) => r.departAt, cell: (r) => <span className="whitespace-nowrap text-[13px]">{fmt.dateTime(r.departAt)}</span> },
    { key: "route", header: t("transportAdmin.route"), sortValue: (r) => tx(r.route), cell: (r) => <span className="font-medium">{tx(r.route)}</span> },
    { key: "vehicle", header: t("transportAdmin.vehicle"), cell: (r) => <div className="text-[13px]"><p className="flex items-center gap-1.5"><BusFront className="size-3.5 text-muted" />{r.vehicle}</p><p className="text-xs text-muted">{r.plate}</p></div> },
    { key: "driver", header: t("transportAdmin.driver"), cell: (r) => <div className="text-[13px]"><p>{(r.driverName.split("|")[locale === "ar" ? 0 : 1] ?? r.driverName).trim()}</p><p className="text-xs text-muted" dir="ltr">{r.driverPhone}</p></div> },
    { key: "group", header: t("transportAdmin.group"), cell: (r) => r.tripId ? <Link href={`/admin/trips/${r.tripId}`} className="font-mono text-xs text-blue-brand hover:underline">{lk.trip.get(r.tripId)?.code}</Link> : "—" },
    { key: "cap", header: t("transportAdmin.capacity"), align: "center", sortValue: (r) => r.capacity, cell: (r) => { const g = groupSize(r); return <span className={g > r.capacity ? "inline-flex items-center gap-1 font-semibold text-bad" : ""}>{g > r.capacity && <AlertTriangle className="size-3.5" />}{fmt.number(g)}/{fmt.number(r.capacity)}</span>; } },
    { key: "status", header: t("common.status"), sortValue: (r) => r.status, cell: (r) => <Badge tone={r.status === "completed" ? "ok" : r.status === "cancelled" ? "bad" : "info"}>{td(`enums.transportStatus.${r.status}`)}</Badge> },
    ...(can("transport.manage") ? [{ key: "act", header: "", cell: (r: TransportRun) => <div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" onClick={() => setEdit(r)} aria-label={t("common.edit")}><Pencil /></Button><Button variant="ghost" size="icon-sm" className="text-bad" onClick={() => setDel(r)} aria-label={t("common.delete")}><Trash2 /></Button></div> }] : []),
  ];

  return (
    <>
      <PageHeader title={t("transportAdmin.title")} description={t("transportAdmin.sub")} actions={can("transport.manage") && <Button onClick={() => setEdit(null)}><Plus /> {t("transportAdmin.new")}</Button>} />
      <DataTable rows={state.transport} columns={columns} getRowId={(r) => r.id} searchText={(r) => `${r.route.ar} ${r.route.en} ${r.vehicle} ${r.plate} ${r.driverName}`} initialSort={{ key: "when", dir: "desc" }} />
      <TransportDialog run={edit} onClose={() => setEdit(undefined)} />
      <ConfirmDialog open={!!del} onOpenChange={(v) => !v && setDel(null)} title={t("common.confirmDelete")} description={t("common.irreversible")} confirmLabel={t("common.yesDelete")} onConfirm={() => { deleteTransport(del!.id); toast.success(t("transportAdmin.deleted")); setDel(null); }} />
    </>
  );
}

function TransportDialog(props: { run: TransportRun | null | undefined; onClose: () => void }) {
  return props.run !== undefined ? <TransportDialogBody key={props.run?.id ?? "new"} {...props} /> : null;
}

function TransportDialogBody({ run, onClose }: { run: TransportRun | null | undefined; onClose: () => void }) {
  const { t, td, fmt } = useI18n();
  const state = useData();
  const saveTransport = useData((s) => s.saveTransport);
  const blank: Omit<TransportRun, "id"> = { vehicle: "Mercedes Tourismo", plate: "", capacity: 49, driverName: "", driverPhone: "", route: { ar: "", en: "" }, departAt: "", tripId: undefined, status: "scheduled" };
  const [r, setR] = React.useState(() => (run ? { ...run } : blank));
  const [err, setErr] = React.useState("");
  const group = r.tripId ? state.travelers.filter((x) => x.tripId === r.tripId).length : 0;
  return (
    <Dialog
      open={run !== undefined}
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={run ? t("transportAdmin.edit") : t("transportAdmin.new")}
      footer={<><Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button><Button onClick={() => {
        if (!r.route.ar.trim() || !r.route.en.trim() || !r.departAt || !r.driverName.trim()) { setErr(t("validation.fixErrors")); return; }
        saveTransport(r, run?.id);
        toast.success(t("transportAdmin.saved"));
        onClose();
      }}>{t("common.save")}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("transportAdmin.routeAr")} required><Input dir="rtl" value={r.route.ar} onChange={(e) => setR({ ...r, route: { ...r.route, ar: e.target.value } })} /></Field>
        <Field label={t("transportAdmin.routeEn")} required><Input dir="ltr" value={r.route.en} onChange={(e) => setR({ ...r, route: { ...r.route, en: e.target.value } })} /></Field>
        <Field label={t("transportAdmin.vehicle")}><Input value={r.vehicle} onChange={(e) => setR({ ...r, vehicle: e.target.value })} /></Field>
        <Field label={t("transportAdmin.plate")}><Input value={r.plate} onChange={(e) => setR({ ...r, plate: e.target.value })} /></Field>
        <Field label={t("transportAdmin.capacity")}><Input type="number" min={1} dir="ltr" value={r.capacity} onChange={(e) => setR({ ...r, capacity: Number(e.target.value) })} /></Field>
        <Field label={t("transportAdmin.departAt")} required><Input type="datetime-local" value={r.departAt.slice(0, 16)} onChange={(e) => setR({ ...r, departAt: e.target.value + ":00" })} /></Field>
        <Field label={t("transportAdmin.driver")} required><Input value={r.driverName} onChange={(e) => setR({ ...r, driverName: e.target.value })} /></Field>
        <Field label={t("transportAdmin.driverPhone")}><Input dir="ltr" value={r.driverPhone} onChange={(e) => setR({ ...r, driverPhone: e.target.value })} /></Field>
        <Field label={t("transportAdmin.group")} hint={group > r.capacity ? <span className="text-bad">{t("transportAdmin.overCapacity", { n: fmt.number(group) })}</span> : undefined}>
          <Select value={r.tripId ?? ""} onChange={(e) => setR({ ...r, tripId: e.target.value || undefined })}><option value="">{t("common.none")}</option>{state.trips.map((x) => <option key={x.id} value={x.id}>{x.code}</option>)}</Select>
        </Field>
        <Field label={t("common.status")}><Select value={r.status} onChange={(e) => setR({ ...r, status: e.target.value as TransportRun["status"] })}>{(["scheduled", "completed", "cancelled"] as const).map((s) => <option key={s} value={s}>{td(`enums.transportStatus.${s}`)}</option>)}</Select></Field>
        {err && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad sm:col-span-2">{err}</p>}
      </div>
    </Dialog>
  );
}
