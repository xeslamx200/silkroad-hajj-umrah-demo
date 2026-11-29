"use client";
import * as React from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { packageReturnDate } from "@/lib/business";
import { monthLabel } from "@/lib/utils";
import { Dialog } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Field, Input, Select, Textarea } from "../../ui/form";
import type { Trip, TripStatus } from "@/lib/types";

const STATUSES: TripStatus[] = ["planning", "preparing", "ready", "in_progress", "returned", "completed"];

type Props = { open: boolean; onOpenChange: (v: boolean) => void; trip?: Trip; onSaved?: (id: string) => void };

export function TripDialog(props: Props) {
  return props.open ? <TripBody {...props} /> : null;
}

function TripBody({ open, onOpenChange, trip, onSaved }: Props) {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const saveTrip = useData((s) => s.saveTrip);
  const packages = state.packages.filter((p) => p.publish !== "archived" || p.id === trip?.packageId);
  // Defaults derived from a package + departure (used on create and when the selection changes)
  const derive = (pid: string, date?: string) => {
    const p = state.packages.find((x) => x.id === pid);
    const d = date ?? p?.departures[0]?.date ?? "";
    return {
      dep: d,
      nameAr: p && d ? `${p.name.ar} – ${monthLabel(d).ar}` : "",
      nameEn: p && d ? `${p.name.en} – ${monthLabel(d).en}` : "",
      capacity: p?.departures.find((x) => x.date === d)?.seats ?? 40,
    };
  };
  const initialPkg = trip?.packageId ?? (packages.find((x) => x.publish === "published") ?? packages[0])?.id ?? "";
  const init = trip ? { dep: trip.departureDate, nameAr: trip.name.ar, nameEn: trip.name.en, capacity: trip.capacity } : derive(initialPkg);
  const [packageId, setPackageId] = React.useState(initialPkg);
  const [dep, setDep] = React.useState(init.dep);
  const [nameAr, setNameAr] = React.useState(init.nameAr);
  const [nameEn, setNameEn] = React.useState(init.nameEn);
  const [capacity, setCapacity] = React.useState(init.capacity);
  const [supervisorId, setSupervisorId] = React.useState(trip?.supervisorId ?? "");
  const [status, setStatus] = React.useState<TripStatus>(trip?.status ?? "planning");
  const [notes, setNotes] = React.useState(trip?.notes ?? "");
  const apply = (v: ReturnType<typeof derive>) => { setDep(v.dep); setNameAr(v.nameAr); setNameEn(v.nameEn); setCapacity(v.capacity); };
  const [err, setErr] = React.useState("");
  const pkg = state.packages.find((p) => p.id === packageId);
  const assigned = trip ? state.travelers.filter((x) => x.tripId === trip.id).length : 0;

  const submit = () => {
    if (!pkg || !dep) { setErr(t("validation.required")); return; }
    if (capacity < Math.max(1, assigned)) { setErr(t("errors.tripCapacity")); return; }
    const id = saveTrip({
      name: { ar: nameAr, en: nameEn }, packageId, departureDate: dep, returnDate: packageReturnDate(pkg, dep), capacity, status,
      supervisorId: supervisorId || undefined, makkahHotelId: trip?.makkahHotelId ?? pkg.makkahHotelId, madinahHotelId: trip?.madinahHotelId ?? pkg.madinahHotelId,
      notes, outboundFlightId: trip?.outboundFlightId, returnFlightId: trip?.returnFlightId, code: trip?.code,
    }, trip?.id);
    toast.success(trip ? t("tripsAdmin.saved") : t("tripsAdmin.created"));
    onSaved?.(id);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={trip ? t("tripsAdmin.edit") : t("tripsAdmin.new")}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button><Button onClick={submit}>{t("common.save")}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("tripsAdmin.package")} required className="sm:col-span-2">
          <Select value={packageId} onChange={(e) => { setPackageId(e.target.value); apply(derive(e.target.value)); }} disabled={!!trip}>
            {packages.map((p) => <option key={p.id} value={p.id}>{tx(p.name)}</option>)}
          </Select>
        </Field>
        <Field label={t("tripsAdmin.departure")} required>
          <Select value={dep} onChange={(e) => apply(derive(packageId, e.target.value))} disabled={!!trip}>
            {pkg?.departures.map((d) => <option key={d.id} value={d.date}>{fmt.date(d.date)}</option>)}
          </Select>
        </Field>
        <Field label={t("tripsAdmin.capacity")} required hint={trip ? `${t("tripsAdmin.occupancy")}: ${fmt.number(assigned)}` : undefined}>
          <Input type="number" min={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} dir="ltr" />
        </Field>
        <Field label={`${t("tripsAdmin.name")} (AR)`}><Input dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} /></Field>
        <Field label={`${t("tripsAdmin.name")} (EN)`}><Input dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} /></Field>
        <Field label={t("tripsAdmin.supervisor")}>
          <Select value={supervisorId} onChange={(e) => setSupervisorId(e.target.value)}>
            <option value="">{t("common.none")}</option>
            {state.employees.filter((e) => e.active && (e.role === "operations" || e.role === "manager")).map((e) => <option key={e.id} value={e.id}>{nm(e)}</option>)}
          </Select>
        </Field>
        <Field label={t("tripsAdmin.status")}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as TripStatus)}>
            {STATUSES.map((s) => <option key={s} value={s}>{td(`enums.tripStatus.${s}`)}</option>)}
          </Select>
        </Field>
        <Field label={t("tripsAdmin.importantNotes")} className="sm:col-span-2"><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("tripsAdmin.notesPh")} /></Field>
        {err && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad sm:col-span-2">{err}</p>}
      </div>
    </Dialog>
  );
}
