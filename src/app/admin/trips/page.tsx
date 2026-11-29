"use client";
import * as React from "react";
import Link from "next/link";
import { Plane, Plus, Users, CalendarRange, UserRound, BedDouble } from "lucide-react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { daysBetween, todayIso } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/form";
import { Card, EmptyState, Progress } from "@/components/ui/misc";
import { PageHeader, RequirePerm, useLookups } from "@/components/admin/common";
import { TripStatusBadge } from "@/components/status";
import { TripDialog } from "@/components/admin/dialogs/trip-dialog";

export default function TripsPage() {
  return (
    <RequirePerm perm="trips.view">
      <Trips />
    </RequirePerm>
  );
}

function Trips() {
  const { t, tx, nm, fmt } = useI18n();
  const router = useRouter();
  const state = useData();
  const { can } = usePermissions();
  const lk = useLookups();
  const [view, setView] = React.useState<"upcoming" | "past" | "all">("upcoming");
  const [open, setOpen] = React.useState(false);
  const today = todayIso();
  const trips = state.trips
    .filter((x) => view === "all" || (view === "upcoming" ? x.returnDate >= today : x.returnDate < today))
    .sort((a, b) => (view === "past" ? b.departureDate.localeCompare(a.departureDate) : a.departureDate.localeCompare(b.departureDate)));

  return (
    <>
      <PageHeader
        title={t("tripsAdmin.title")}
        description={t("tripsAdmin.sub")}
        actions={can("trips.manage") && <Button onClick={() => setOpen(true)}><Plus /> {t("tripsAdmin.new")}</Button>}
      />
      <Segmented
        className="mb-5"
        value={view}
        onChange={setView}
        options={[
          { value: "upcoming", label: t("flightsAdmin.upcoming") },
          { value: "past", label: t("flightsAdmin.past") },
          { value: "all", label: t("common.all") },
        ]}
      />
      {trips.length === 0 ? (
        <Card><EmptyState icon={CalendarRange} title={t("common.noData")} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {trips.map((x) => {
            const used = state.travelers.filter((y) => y.tripId === x.id).length;
            const rooms = state.rooms.filter((r) => r.tripId === x.id);
            const beds = rooms.reduce((s, r) => s + r.occupantIds.length, 0);
            const days = daysBetween(today, x.departureDate);
            const pkg = lk.pkg.get(x.packageId);
            return (
              <Link key={x.id} href={`/admin/trips/${x.id}`} className="group rounded-lg border border-line bg-white p-5 shadow-card transition-colors hover:border-line-strong">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-teal-brand-dark" dir="ltr">{x.code}</p>
                    <h3 className="mt-1 truncate font-semibold text-ink group-hover:text-blue-brand">{tx(pkg?.name)}</h3>
                  </div>
                  <TripStatusBadge status={x.status} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
                  <p className="flex items-center gap-2 text-ink-soft"><CalendarRange className="size-4 text-muted" />{fmt.dateShort(x.departureDate)} → {fmt.dateShort(x.returnDate)}</p>
                  <p className="flex items-center gap-2 text-ink-soft"><UserRound className="size-4 text-muted" /><span className="truncate">{x.supervisorId ? nm(lk.employee.get(x.supervisorId)) : "—"}</span></p>
                  <p className="flex items-center gap-2 text-ink-soft"><Plane className="size-4 text-muted" />{x.outboundFlightId ? state.flights.find((f) => f.id === x.outboundFlightId)?.flightNo : t("tripsAdmin.noFlight")}</p>
                  <p className="flex items-center gap-2 text-ink-soft"><BedDouble className="size-4 text-muted" />{fmt.number(rooms.length)} · {fmt.number(beds)}/{fmt.number(used * 2)}</p>
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs"><span className="flex items-center gap-1.5 text-muted"><Users className="size-3.5" />{t("overview.capacityUsed", { used: fmt.number(used), cap: fmt.number(x.capacity) })}</span>{days >= 0 && <span className="font-medium">{t("overview.inDays", { n: fmt.number(days) })}</span>}</div>
                  <Progress value={(used / x.capacity) * 100} tone={used >= x.capacity ? "ok" : "info"} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <TripDialog open={open} onOpenChange={setOpen} onSaved={(id) => router.push(`/admin/trips/${id}`)} />
    </>
  );
}
