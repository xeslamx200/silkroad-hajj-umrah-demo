"use client";
import * as React from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { useLookups } from "../common";
import { TripStatusBadge } from "../../status";
import type { Traveler } from "@/lib/types";

type Props = { open: boolean; onOpenChange: (v: boolean) => void; travelerIds: string[]; onDone?: () => void };

export function AssignTripDialog(props: Props) {
  return props.open ? <AssignBody {...props} /> : null;
}

function AssignBody({ open, onOpenChange, travelerIds, onDone }: Props) {
  const { t, td, tx, fmt } = useI18n();
  const state = useData();
  const assignToTrip = useData((s) => s.assignToTrip);
  const lk = useLookups();
  const travelers = travelerIds.map((id) => lk.traveler.get(id)).filter(Boolean) as Traveler[];
  const keys = new Set(travelers.map((x) => { const b = lk.booking.get(x.bookingId)!; return `${b.packageId}|${b.departureDate}`; }));
  const [pkgId, dep] = keys.size === 1 ? [...keys][0].split("|") : ["", ""];
  const trips = state.trips.filter((x) => x.packageId === pkgId && x.departureDate === dep);
  const [tripId, setTripId] = React.useState(() => trips[0]?.id ?? "");

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("travelers.assignToTrip")}
      description={t("travelers.onlyMatching")}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button><Button disabled={!tripId} onClick={() => {
        const r = assignToTrip(tripId, travelerIds);
        if (!r.ok) { toast.error(td(`errors.${r.error}`)); return; }
        toast.success(t("travelers.assigned", { n: fmt.number(r.value) }));
        onDone?.();
        onOpenChange(false);
      }}>{t("common.assign")}</Button></>}
    >
      {keys.size > 1 ? (
        <p className="rounded-md bg-warn-bg p-3 text-sm text-warn">{t("travelers.onlyMatching")}</p>
      ) : trips.length === 0 ? (
        <p className="rounded-md bg-warn-bg p-3 text-sm text-warn">{t("travelers.noMatchingTrip")}</p>
      ) : (
        <div className="space-y-2">
          {trips.map((x) => {
            const used = state.travelers.filter((y) => y.tripId === x.id).length;
            return (
              <label key={x.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 ${tripId === x.id ? "border-navy-900 bg-navy-50" : "border-line"}`}>
                <span className="flex items-center gap-3">
                  <input type="radio" name="trip" checked={tripId === x.id} onChange={() => setTripId(x.id)} />
                  <span><span className="block font-mono text-sm font-semibold">{x.code}</span><span className="block text-xs text-muted">{tx(lk.pkg.get(x.packageId)?.name)} · {fmt.date(x.departureDate)}</span></span>
                </span>
                <span className="text-end text-xs"><TripStatusBadge status={x.status} /><span className="mt-1 block text-muted">{t("tripsAdmin.capacityLeft", { n: fmt.number(x.capacity - used) })}</span></span>
              </label>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
