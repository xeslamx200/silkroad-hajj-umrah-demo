"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Pencil, Plane, Plus, Trash2, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { nowIso } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Segmented, Select } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, PersonCell, RequirePerm, useLookups } from "@/components/admin/common";
import type { Flight } from "@/lib/types";

export default function FlightsPage() {
  return (
    <RequirePerm perm="flights.view">
      <Flights />
    </RequirePerm>
  );
}

function Flights() {
  const { t, td, nm, fmt } = useI18n();
  const state = useData();
  const deleteFlight = useData((s) => s.deleteFlight);
  const { can } = usePermissions();
  const lk = useLookups();
  const [view, setView] = React.useState<"upcoming" | "past">("upcoming");
  const [edit, setEdit] = React.useState<Flight | null | undefined>(undefined);
  const [del, setDel] = React.useState<Flight | null>(null);
  const [pax, setPax] = React.useState<Flight | null>(null);
  const now = nowIso().slice(0, 16);
  const rows = state.flights.filter((f) => (view === "upcoming" ? f.departAt >= now : f.departAt < now));
  const paxOf = (f: Flight) => (f.tripId ? state.travelers.filter((x) => x.tripId === f.tripId) : []);

  const columns: Column<Flight>[] = [
    { key: "no", header: t("flightsAdmin.flightNo"), sortValue: (f) => f.flightNo, cell: (f) => <div><p className="font-mono font-semibold" dir="ltr">{f.flightNo}</p><p className="text-xs text-muted">{f.airline}</p></div> },
    { key: "route", header: t("flightsAdmin.route"), cell: (f) => <span className="inline-flex items-center gap-2 font-semibold" dir="ltr">{f.from} <Plane className="size-3.5 text-blue-brand" /> {f.to}</span> },
    { key: "dep", header: t("flightsAdmin.departAt"), sortValue: (f) => f.departAt, cell: (f) => <span className="whitespace-nowrap text-[13px]">{fmt.dateTime(f.departAt)}</span> },
    { key: "arr", header: t("flightsAdmin.arriveAt"), sortValue: (f) => f.arriveAt, cell: (f) => <span className="whitespace-nowrap text-[13px] text-ink-soft">{fmt.dateTime(f.arriveAt)}</span> },
    { key: "dir", header: t("flightsAdmin.direction"), sortValue: (f) => f.direction, cell: (f) => <Badge tone={f.direction === "outbound" ? "info" : "teal"}>{td(`enums.flightDirection.${f.direction}`)}</Badge> },
    { key: "trip", header: t("flightsAdmin.trip"), cell: (f) => f.tripId ? <Link href={`/admin/trips/${f.tripId}`} className="font-mono text-xs text-blue-brand hover:underline">{lk.trip.get(f.tripId)?.code}</Link> : "—" },
    { key: "ticket", header: t("flightsAdmin.ticketInfo"), cell: (f) => <div className="text-xs"><p>{td(`enums.cabin.${f.cabin}`)} · {f.baggage}</p><p className="font-mono text-muted">PNR {f.pnr}</p></div> },
    { key: "pax", header: t("flightsAdmin.passengers"), align: "center", sortValue: (f) => paxOf(f).length, cell: (f) => <button type="button" onClick={() => setPax(f)} className="inline-flex cursor-pointer items-center gap-1 text-blue-brand hover:underline"><Users className="size-3.5" />{fmt.number(paxOf(f).length)}/{fmt.number(f.seats)}</button> },
    ...(can("flights.manage") ? [{ key: "act", header: "", cell: (f: Flight) => <div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" onClick={() => setEdit(f)} aria-label={t("common.edit")}><Pencil /></Button><Button variant="ghost" size="icon-sm" className="text-bad" onClick={() => setDel(f)} aria-label={t("common.delete")}><Trash2 /></Button></div> }] : []),
  ];

  return (
    <>
      <PageHeader title={t("flightsAdmin.title")} description={t("flightsAdmin.sub")} actions={can("flights.manage") && <Button onClick={() => setEdit(null)}><Plus /> {t("flightsAdmin.new")}</Button>} />
      <Segmented className="mb-5" value={view} onChange={setView} options={[{ value: "upcoming", label: t("flightsAdmin.upcoming") }, { value: "past", label: t("flightsAdmin.past") }]} />
      <DataTable rows={rows} columns={columns} getRowId={(f) => f.id} searchText={(f) => `${f.flightNo} ${f.airline} ${f.from} ${f.to} ${f.pnr}`} initialSort={{ key: "dep", dir: view === "upcoming" ? "asc" : "desc" }} />
      <FlightDialog flight={edit} onClose={() => setEdit(undefined)} />
      <ConfirmDialog open={!!del} onOpenChange={(v) => !v && setDel(null)} title={t("common.confirmDelete")} description={t("common.irreversible")} confirmLabel={t("common.yesDelete")} onConfirm={() => { deleteFlight(del!.id); toast.success(t("flightsAdmin.deleted")); setDel(null); }} />
      <Dialog open={!!pax} onOpenChange={(v) => !v && setPax(null)} title={`${t("flightsAdmin.passengers")} — ${pax?.flightNo ?? ""}`}>
        {pax && paxOf(pax).length === 0 ? <p className="text-sm text-muted">{t("common.noData")}</p> : (
          <ul className="divide-y divide-line">{pax && paxOf(pax).map((x, i) => <li key={x.id} className="flex items-center justify-between py-2"><PersonCell name={nm(x)} sub={x.passportNo} /><span className="text-xs text-muted tabular">{fmt.number(i + 1)}</span></li>)}</ul>
        )}
      </Dialog>
    </>
  );
}

function FlightDialog(props: { flight: Flight | null | undefined; onClose: () => void }) {
  return props.flight !== undefined ? <FlightDialogBody key={props.flight?.id ?? "new"} {...props} /> : null;
}

function FlightDialogBody({ flight, onClose }: { flight: Flight | null | undefined; onClose: () => void }) {
  const { t, td } = useI18n();
  const state = useData();
  const saveFlight = useData((s) => s.saveFlight);
  const blank: Omit<Flight, "id"> = { airline: "EgyptAir", flightNo: "", from: "CAI", to: "JED", departAt: "", arriveAt: "", direction: "outbound", tripId: undefined, seats: 40, cabin: "economy", pnr: "", baggage: "23kg × 2" };
  const [f, setF] = React.useState(() => (flight ? { ...flight } : blank));
  const [err, setErr] = React.useState("");
  const airports = ["CAI", "HBE", "JED", "MED"];
  return (
    <Dialog
      open={flight !== undefined}
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={flight ? t("flightsAdmin.edit") : t("flightsAdmin.new")}
      footer={<><Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button><Button onClick={() => {
        if (!f.flightNo.trim() || !f.departAt || !f.arriveAt) { setErr(t("validation.fixErrors")); return; }
        if (f.arriveAt <= f.departAt) { setErr(t("flightsAdmin.arrivalAfter")); return; }
        if (f.from === f.to) { setErr(t("validation.invalid")); return; }
        saveFlight(f, flight?.id);
        toast.success(t("flightsAdmin.saved"));
        onClose();
      }}>{t("common.save")}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("flightsAdmin.airline")}><Select value={f.airline} onChange={(e) => setF({ ...f, airline: e.target.value })}>{["EgyptAir", "Saudia", "Nile Air", "flynas", "flyadeal"].map((a) => <option key={a}>{a}</option>)}</Select></Field>
        <Field label={t("flightsAdmin.flightNo")} required><Input dir="ltr" value={f.flightNo} onChange={(e) => setF({ ...f, flightNo: e.target.value.toUpperCase() })} placeholder="MS 671" /></Field>
        <Field label={t("flightsAdmin.direction")}><Select value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value as Flight["direction"] })}><option value="outbound">{t("enums.flightDirection.outbound")}</option><option value="return">{t("enums.flightDirection.return")}</option></Select></Field>
        <Field label={t("flightsAdmin.from")}><Select value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })}>{airports.map((a) => <option key={a}>{a}</option>)}</Select></Field>
        <Field label={t("flightsAdmin.to")}><Select value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}>{airports.map((a) => <option key={a}>{a}</option>)}</Select></Field>
        <Field label={t("flightsAdmin.seats")}><Input type="number" min={1} dir="ltr" value={f.seats} onChange={(e) => setF({ ...f, seats: Number(e.target.value) })} /></Field>
        <Field label={t("flightsAdmin.departAt")} required><Input type="datetime-local" value={f.departAt.slice(0, 16)} onChange={(e) => setF({ ...f, departAt: e.target.value + ":00" })} /></Field>
        <Field label={t("flightsAdmin.arriveAt")} required><Input type="datetime-local" value={f.arriveAt.slice(0, 16)} onChange={(e) => setF({ ...f, arriveAt: e.target.value + ":00" })} /></Field>
        <Field label={t("flightsAdmin.cabin")}><Select value={f.cabin} onChange={(e) => setF({ ...f, cabin: e.target.value as Flight["cabin"] })}><option value="economy">{td("enums.cabin.economy")}</option><option value="business">{td("enums.cabin.business")}</option></Select></Field>
        <Field label={t("flightsAdmin.trip")}><Select value={f.tripId ?? ""} onChange={(e) => setF({ ...f, tripId: e.target.value || undefined })}><option value="">{t("common.none")}</option>{state.trips.map((x) => <option key={x.id} value={x.id}>{x.code}</option>)}</Select></Field>
        <Field label={t("flightsAdmin.pnr")}><Input dir="ltr" value={f.pnr} onChange={(e) => setF({ ...f, pnr: e.target.value.toUpperCase() })} /></Field>
        <Field label={t("flightsAdmin.baggage")}><Input dir="ltr" value={f.baggage} onChange={(e) => setF({ ...f, baggage: e.target.value })} /></Field>
        {err && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad sm:col-span-3">{err}</p>}
      </div>
    </Dialog>
  );
}
