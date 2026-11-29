"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle, BedDouble, Download, Pencil, Plane, PlaneLanding, PlaneTakeoff, Plus, Trash2, UserPlus, Wand2, X, Phone, BusFront, Printer,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { travelerDocOverall } from "@/lib/business";
import { addDays, downloadCsv, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Card, CardBody, CardHeader, DL, EmptyState, Progress, Stars, Tabs, TabPanel } from "@/components/ui/misc";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { PageHeader, PersonCell, RequirePerm, useLookups } from "@/components/admin/common";
import { DocStatusBadge, TripStatusBadge } from "@/components/status";
import { TripDialog } from "@/components/admin/dialogs/trip-dialog";
import type { Room, RoomType } from "@/lib/types";

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const exists = useData((s) => s.trips.some((x) => x.id === id));
  const { t } = useI18n();
  return (
    <RequirePerm perm="trips.view">
      {exists ? <TripDetail id={id} /> : <EmptyState icon={AlertTriangle} title={t("common.notFound")} action={<Button asChild variant="outline"><Link href="/admin/trips">{t("common.goBack")}</Link></Button>} />}
    </RequirePerm>
  );
}

function TripDetail({ id }: { id: string }) {
  const { t, td, tx, nm, fmt } = useI18n();
  const router = useRouter();
  const state = useData();
  const { can } = usePermissions();
  const lk = useLookups();
  const deleteTrip = useData((s) => s.deleteTrip);
  const unassignFromTrip = useData((s) => s.unassignFromTrip);
  const trip = state.trips.find((x) => x.id === id)!;
  const pkg = lk.pkg.get(trip.packageId);
  const travelers = state.travelers.filter((x) => x.tripId === id);
  const supervisor = trip.supervisorId ? lk.employee.get(trip.supervisorId) : undefined;
  const outbound = state.flights.find((f) => f.id === trip.outboundFlightId);
  const ret = state.flights.find((f) => f.id === trip.returnFlightId);
  const transport = state.transport.filter((x) => x.tripId === id).sort((a, b) => a.departAt.localeCompare(b.departAt));
  const manage = can("trips.manage");
  const [tab, setTab] = React.useState("info");
  const [edit, setEdit] = React.useState(false);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [del, setDel] = React.useState(false);

  const exportManifest = () =>
    downloadCsv(`${trip.code}-manifest.csv`, [
      ["#", t("common.nameEn"), t("common.nameAr"), t("booking.gender"), t("booking.dob"), t("booking.passportNo"), t("booking.passportExpiry"), t("travelers.booking"), t("travelers.makkahRoom"), t("travelers.madinahRoom"), t("travelers.special")],
      ...travelers.map((x, i) => {
        const rooms = state.rooms.filter((r) => r.tripId === id && r.occupantIds.includes(x.id));
        return [i + 1, x.nameEn, x.nameAr, x.gender, x.dob, x.passportNo, x.passportExpiry, lk.booking.get(x.bookingId)?.ref ?? "", rooms.find((r) => r.hotelId === trip.makkahHotelId)?.roomNo ?? "", rooms.find((r) => r.hotelId === trip.madinahHotelId)?.roomNo ?? "", x.specialNeeds];
      }),
    ]);

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3">{tx(trip.name)}<TripStatusBadge status={trip.status} /></span>}
        description={<span><span className="font-mono" dir="ltr">{trip.code}</span> · {fmt.date(trip.departureDate)} → {fmt.date(trip.returnDate)}</span>}
        actions={
          <>
            <Button variant="outline" onClick={exportManifest}><Download /> {t("tripsAdmin.manifest")}</Button>
            <Button variant="outline" onClick={() => window.print()}><Printer /> {t("common.print")}</Button>
            {manage && <Button variant="outline" onClick={() => setEdit(true)}><Pencil /> {t("common.edit")}</Button>}
            {manage && <Button variant="danger-outline" size="icon" onClick={() => setDel(true)} aria-label={t("common.delete")}><Trash2 /></Button>}
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[13px] text-muted">{t("tripsAdmin.occupancy")}</p>
          <p className="mt-1 text-2xl font-bold tabular">{fmt.number(travelers.length)} <span className="text-base font-normal text-muted">/ {fmt.number(trip.capacity)}</span></p>
          <Progress className="mt-2" value={(travelers.length / trip.capacity) * 100} tone={travelers.length >= trip.capacity ? "ok" : "info"} />
        </Card>
        <Card className="p-4"><p className="text-[13px] text-muted">{t("tripsAdmin.supervisor")}</p><p className="mt-1 font-semibold">{supervisor ? nm(supervisor) : "—"}</p><p className="text-xs text-muted">{supervisor ? tx(supervisor.title) : ""}</p></Card>
        <Card className="p-4"><p className="text-[13px] text-muted">{t("tripsAdmin.tabs.flights")}</p><p className="mt-1 font-semibold" dir="ltr">{outbound ? `${outbound.flightNo} / ${ret?.flightNo ?? "—"}` : "—"}</p><p className="text-xs text-muted">{outbound?.airline ?? t("tripsAdmin.noFlight")}</p></Card>
        <Card className="p-4"><p className="text-[13px] text-muted">{t("tripsAdmin.tabs.rooms")}</p><p className="mt-1 font-semibold tabular">{fmt.number(state.rooms.filter((r) => r.tripId === id).length)}</p><p className="text-xs text-muted">{tx(lk.hotel.get(trip.makkahHotelId)?.name)}</p></Card>
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        tabs={[
          { value: "info", label: t("tripsAdmin.tabs.info") },
          { value: "travelers", label: t("tripsAdmin.tabs.travelers"), count: travelers.length },
          { value: "rooms", label: t("tripsAdmin.tabs.rooms") },
          { value: "flights", label: t("tripsAdmin.tabs.flights") },
          { value: "transport", label: t("tripsAdmin.tabs.transport"), count: transport.length },
          { value: "itinerary", label: t("tripsAdmin.tabs.itinerary") },
        ]}
      >
        <TabPanel value="info">
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <Card>
              <CardBody>
                <DL cols={2} items={[
                  { label: t("tripsAdmin.code"), value: <span className="font-mono" dir="ltr">{trip.code}</span> },
                  { label: t("tripsAdmin.package"), value: pkg ? <Link href={`/admin/packages/${pkg.id}`} className="text-blue-brand hover:underline">{tx(pkg.name)}</Link> : "—" },
                  { label: t("tripsAdmin.departure"), value: `${fmt.dateLong(trip.departureDate)} · ${fmt.hijri(trip.departureDate)}` },
                  { label: t("tripsAdmin.return"), value: fmt.dateLong(trip.returnDate) },
                  { label: t("details.makkahHotel"), value: tx(lk.hotel.get(trip.makkahHotelId)?.name) },
                  { label: t("details.madinahHotel"), value: tx(lk.hotel.get(trip.madinahHotelId)?.name) },
                  { label: t("tripsAdmin.capacity"), value: fmt.number(trip.capacity) },
                  { label: t("tripsAdmin.status"), value: <TripStatusBadge status={trip.status} /> },
                ]} />
                <div className="mt-6">
                  <p className="mb-2 text-sm font-semibold">{t("tripsAdmin.importantNotes")}</p>
                  <p className="whitespace-pre-line rounded-lg bg-[#fffdf5] p-3 text-sm text-ink-soft">{trip.notes || "—"}</p>
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={t("tripsAdmin.supervisorDetails")} />
              <CardBody>
                {supervisor ? (
                  <div className="flex items-center gap-3">
                    <Avatar name={supervisor.nameEn} size={44} />
                    <div>
                      <p className="font-semibold">{nm(supervisor)}</p>
                      <p className="text-xs text-muted">{tx(supervisor.title)}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-[13px]" dir="ltr"><Phone className="size-3.5" />{supervisor.phone}</p>
                    </div>
                  </div>
                ) : <p className="text-sm text-muted">—</p>}
              </CardBody>
            </Card>
          </div>
        </TabPanel>

        <TabPanel value="travelers">
          <Card>
            <CardHeader
              title={t("tripsAdmin.tabs.travelers")}
              description={t("tripsAdmin.capacityLeft", { n: fmt.number(trip.capacity - travelers.length) })}
              action={manage && <Button size="sm" onClick={() => setAssignOpen(true)}><UserPlus /> {t("tripsAdmin.assignTravelers")}</Button>}
            />
            {travelers.length === 0 ? <EmptyState compact title={t("common.noData")} /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
                    <th className="px-4 py-2.5 text-start font-semibold">#</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.name")}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.booking")}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.passport")}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.docs")}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.room")}</th>
                    <th className="px-3 py-2.5" />
                  </tr></thead>
                  <tbody>
                    {travelers.map((x, i) => {
                      const rooms = state.rooms.filter((r) => r.tripId === id && r.occupantIds.includes(x.id));
                      return (
                        <tr key={x.id} className="border-b border-line/70 last:border-0">
                          <td className="px-4 py-2.5 text-muted tabular">{fmt.number(i + 1)}</td>
                          <td className="px-3 py-2.5"><PersonCell name={nm(x)} sub={`${td(`enums.gender.${x.gender}`)}${x.specialNeeds ? ` · ${x.specialNeeds}` : ""}`} /></td>
                          <td className="px-3 py-2.5"><Link href={`/admin/bookings/${x.bookingId}`} className="font-mono text-xs text-blue-brand hover:underline" dir="ltr">{lk.booking.get(x.bookingId)?.ref}</Link></td>
                          <td className="px-3 py-2.5 font-mono text-xs" dir="ltr">{x.passportNo}</td>
                          <td className="px-3 py-2.5"><DocStatusBadge status={travelerDocOverall(state.documents, x)} /></td>
                          <td className="px-3 py-2.5 text-xs">{rooms.length ? rooms.map((r) => `${r.hotelId === trip.makkahHotelId ? t("enums.city.makkah") : t("enums.city.madinah")} #${r.roomNo}`).join(" · ") : <span className="text-warn">—</span>}</td>
                          <td className="px-3 py-2.5 text-end">{manage && <Button variant="ghost" size="sm" className="text-bad" onClick={() => { unassignFromTrip(x.id); toast.success(t("common.success")); }}>{t("tripsAdmin.unassign")}</Button>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabPanel>

        <TabPanel value="rooms">
          <div className="space-y-6">
            {[trip.makkahHotelId, trip.madinahHotelId].map((hid) => <HotelRooms key={hid} tripId={id} hotelId={hid} />)}
          </div>
        </TabPanel>

        <TabPanel value="flights">
          <div className="grid gap-4 md:grid-cols-2">
            {[outbound, ret].map((f, i) => (
              <Card key={i}>
                <CardHeader title={i === 0 ? t("enums.flightDirection.outbound") : t("enums.flightDirection.return")} icon={i === 0 ? PlaneTakeoff : PlaneLanding} />
                <CardBody>
                  {f ? (
                    <>
                      <div className="flex items-center justify-between" dir="ltr">
                        <div><p className="text-2xl font-bold">{f.from}</p><p className="text-xs text-muted">{fmt.dateTime(f.departAt)}</p></div>
                        <div className="flex flex-1 items-center gap-2 px-4"><span className="h-px flex-1 bg-line-strong" /><Plane className="size-4 text-blue-brand" /><span className="h-px flex-1 bg-line-strong" /></div>
                        <div className="text-end"><p className="text-2xl font-bold">{f.to}</p><p className="text-xs text-muted">{fmt.dateTime(f.arriveAt)}</p></div>
                      </div>
                      <DL className="mt-5" cols={3} items={[
                        { label: t("flightsAdmin.airline"), value: f.airline },
                        { label: t("flightsAdmin.flightNo"), value: <span dir="ltr">{f.flightNo}</span> },
                        { label: t("flightsAdmin.pnr"), value: <span className="font-mono">{f.pnr}</span> },
                        { label: t("flightsAdmin.cabin"), value: td(`enums.cabin.${f.cabin}`) },
                        { label: t("flightsAdmin.baggage"), value: f.baggage },
                        { label: t("flightsAdmin.passengers"), value: `${fmt.number(travelers.length)} / ${fmt.number(f.seats)}` },
                      ]} />
                    </>
                  ) : (
                    <EmptyState compact icon={Plane} title={t("tripsAdmin.noFlight")} action={can("flights.manage") && <Button asChild size="sm" variant="outline"><Link href="/admin/flights">{t("tripsAdmin.linkFlight")}</Link></Button>} />
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        </TabPanel>

        <TabPanel value="transport">
          <Card>
            {transport.length === 0 ? <EmptyState compact icon={BusFront} title={t("tripsAdmin.noTransport")} action={can("transport.manage") && <Button asChild size="sm" variant="outline"><Link href="/admin/transport">{t("transportAdmin.new")}</Link></Button>} /> : (
              <ul className="divide-y divide-line">
                {transport.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-md bg-navy-50 text-navy-800"><BusFront className="size-4" /></span>
                      <div><p className="text-sm font-medium">{tx(r.route)}</p><p className="text-xs text-muted">{fmt.dateTime(r.departAt)} · {r.vehicle} · {r.driverName.split("|")[0]}</p></div>
                    </div>
                    <Badge tone={r.status === "completed" ? "ok" : r.status === "cancelled" ? "bad" : "info"}>{td(`enums.transportStatus.${r.status}`)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabPanel>

        <TabPanel value="itinerary">
          <Card><CardBody>
            {pkg && (
              <ol className="space-y-4">
                {pkg.itinerary.map((d, i) => (
                  <li key={i} className="flex gap-4">
                    <div className="w-28 shrink-0 text-xs">
                      <p className="font-semibold text-teal-brand-dark">{d.toDay && d.toDay > d.day ? t("details.daysRange", { from: d.day, to: d.toDay }) : t("details.dayN", { n: d.day })}</p>
                      <p className="text-muted">{fmt.dateShort(addDays(trip.departureDate, d.day - 1))}{d.toDay && d.toDay > d.day ? ` – ${fmt.dateShort(addDays(trip.departureDate, d.toDay - 1))}` : ""}</p>
                    </div>
                    <div><p className="text-sm font-semibold">{tx(d.title)}</p><p className="mt-0.5 text-[13px] text-ink-soft">{tx(d.description)}</p></div>
                  </li>
                ))}
              </ol>
            )}
          </CardBody></Card>
        </TabPanel>
      </Tabs>

      <TripDialog open={edit} onOpenChange={setEdit} trip={trip} />
      <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} tripId={id} />
      <ConfirmDialog
        open={del}
        onOpenChange={setDel}
        title={t("common.confirmDelete")}
        description={travelers.length ? t("tripsAdmin.deleteBlocked") : t("common.irreversible")}
        confirmLabel={t("common.yesDelete")}
        onConfirm={() => {
          const r = deleteTrip(id);
          if (!r.ok) { toast.error(t("tripsAdmin.deleteBlocked")); setDel(false); return; }
          toast.success(t("tripsAdmin.deleted"));
          router.push("/admin/trips");
        }}
      />
    </>
  );
}

type AssignProps = { open: boolean; onOpenChange: (v: boolean) => void; tripId: string };

function AssignDialog(props: AssignProps) {
  return props.open ? <AssignBody {...props} /> : null;
}

function AssignBody({ open, onOpenChange, tripId }: AssignProps) {
  const { t, td, nm, fmt } = useI18n();
  const state = useData();
  const assignToTrip = useData((s) => s.assignToTrip);
  const trip = state.trips.find((x) => x.id === tripId)!;
  const [sel, setSel] = React.useState<string[]>([]);
  const bookings = state.bookings.filter((b) => b.packageId === trip.packageId && b.departureDate === trip.departureDate && b.status !== "cancelled");
  const groups = bookings.map((b) => ({ b, ts: state.travelers.filter((x) => x.bookingId === b.id && x.tripId !== tripId) })).filter((g) => g.ts.length > 0);
  const left = trip.capacity - state.travelers.filter((x) => x.tripId === tripId).length;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={t("tripsAdmin.assignTravelers")}
      description={`${t("tripsAdmin.eligible")} · ${t("tripsAdmin.capacityLeft", { n: fmt.number(left) })}`}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button><Button disabled={!sel.length} onClick={() => {
        const r = assignToTrip(tripId, sel);
        if (!r.ok) { toast.error(td(`errors.${r.error}`)); return; }
        toast.success(t("travelers.assigned", { n: fmt.number(r.value) }));
        onOpenChange(false);
      }}>{t("common.assign")} ({fmt.number(sel.length)})</Button></>}
    >
      {groups.length === 0 ? <EmptyState compact title={t("tripsAdmin.noEligible")} /> : (
        <div className="space-y-3">
          {sel.length > left && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad">{t("errors.tripCapacity")}</p>}
          {groups.map(({ b, ts }) => {
            const all = ts.every((x) => sel.includes(x.id));
            return (
              <div key={b.id} className="rounded-lg border border-line">
                <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas/60 px-3 py-2">
                  <Checkbox checked={all} onChange={(v) => setSel((s) => (v ? [...new Set([...s, ...ts.map((x) => x.id)])] : s.filter((id) => !ts.some((x) => x.id === id))))} label={<span className="text-sm font-semibold"><span className="font-mono" dir="ltr">{b.ref}</span> · {nm(state.customers.find((c) => c.id === b.customerId))}</span>} />
                  <span className="text-xs text-muted">{td(`enums.bookingStatus.${b.status}`)}</span>
                </div>
                <div className="grid gap-2 p-3 sm:grid-cols-2">
                  {ts.map((x) => (
                    <Checkbox key={x.id} checked={sel.includes(x.id)} onChange={(v) => setSel((s) => (v ? [...s, x.id] : s.filter((y) => y !== x.id)))} label={<span className="text-[13px]">{nm(x)} <span className="text-xs text-muted">· {td(`enums.relation.${x.relation}`)}</span></span>} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}

function HotelRooms({ tripId, hotelId }: { tripId: string; hotelId: string }) {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const { can } = usePermissions();
  const addRooms = useData((s) => s.addRooms);
  const deleteRoom = useData((s) => s.deleteRoom);
  const assignRoom = useData((s) => s.assignRoom);
  const unassignRoom = useData((s) => s.unassignRoom);
  const autoAllocate = useData((s) => s.autoAllocate);
  const hotel = state.hotels.find((h) => h.id === hotelId);
  const rooms = state.rooms.filter((r) => r.tripId === tripId && r.hotelId === hotelId).sort((a, b) => a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true }));
  const travelers = state.travelers.filter((x) => x.tripId === tripId);
  const placed = new Set(rooms.flatMap((r) => r.occupantIds));
  const unplaced = travelers.filter((x) => !placed.has(x.id));
  const manage = can("trips.manage");
  const [addOpen, setAddOpen] = React.useState(false);
  const [rt, setRt] = React.useState<RoomType>("quad");
  const [count, setCount] = React.useState(3);
  const [start, setStart] = React.useState(rooms.length ? Number(rooms.at(-1)!.roomNo) + 1 : 1201);
  const tv = (id: string) => state.travelers.find((x) => x.id === id);
  const beds = rooms.reduce((s, r) => s + r.capacity, 0);

  const onAssign = (room: Room, travelerId: string) => {
    const r = assignRoom(room.id, travelerId);
    if (!r.ok) toast.error(td(`errors.${r.error}`, { capacity: room.capacity }));
  };

  return (
    <Card>
      <CardHeader
        title={<span className="flex items-center gap-2">{tx(hotel?.name)} <Stars n={hotel?.stars ?? 0} /></span>}
        description={`${td(`enums.city.${hotel?.city ?? "makkah"}`)} · ${fmt.number(rooms.length)} ${t("hotelsAdmin.rooms")} · ${fmt.number(placed.size)} / ${fmt.number(beds)} ${t("hotelsAdmin.capacity")}`}
        action={manage && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}><Plus /> {t("tripsAdmin.addRooms")}</Button>
            <Button size="sm" disabled={!unplaced.length || !rooms.length} onClick={() => {
              const r = autoAllocate(tripId, hotelId);
              if (!r.ok) toast.error(td(`errors.${r.error}`));
              else toast.success(t("tripsAdmin.allocated", { n: fmt.number(r.value) }));
            }}><Wand2 /> {t("tripsAdmin.autoAllocate")}</Button>
          </div>
        )}
      />
      <CardBody>
        {unplaced.length > 0 ? (
          <div className="mb-4 rounded-lg border border-warn/25 bg-warn-bg/50 p-3">
            <p className="mb-2 text-xs font-semibold text-warn">{t("tripsAdmin.unallocated", { n: fmt.number(unplaced.length) })}</p>
            <div className="flex flex-wrap gap-1.5">{unplaced.map((x) => <span key={x.id} className="rounded-full bg-white px-2 py-0.5 text-xs">{nm(x)}</span>)}</div>
          </div>
        ) : travelers.length > 0 ? (
          <p className="mb-4 rounded-lg bg-ok-bg px-3 py-2 text-xs font-medium text-ok">{t("tripsAdmin.allAllocated")}</p>
        ) : null}
        {rooms.length === 0 ? <EmptyState compact icon={BedDouble} title={t("tripsAdmin.noRooms")} /> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {rooms.map((r) => {
              const full = r.occupantIds.length >= r.capacity;
              return (
                <div key={r.id} className={cn("rounded-lg border p-3", full ? "border-ok/30 bg-ok-bg/30" : "border-line")}>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold">{t("tripsAdmin.roomNo", { no: r.roomNo })}</p>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={full ? "ok" : "neutral"}>{td(`enums.roomType.${r.type}`)} · {fmt.number(r.occupantIds.length)}/{fmt.number(r.capacity)}</Badge>
                      {manage && r.occupantIds.length === 0 && (
                        <button type="button" className="cursor-pointer text-muted hover:text-bad" onClick={() => { const x = deleteRoom(r.id); if (!x.ok) toast.error(td(`errors.${x.error}`)); }} aria-label={t("tripsAdmin.deleteRoom")}><Trash2 className="size-3.5" /></button>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-1">
                    {r.occupantIds.map((oid) => (
                      <li key={oid} className="flex items-center justify-between gap-2 rounded bg-white px-2 py-1 text-xs">
                        <span className="truncate">{nm(tv(oid))}</span>
                        {manage && <button type="button" className="cursor-pointer text-muted hover:text-bad" onClick={() => unassignRoom(r.id, oid)} aria-label={t("common.remove")}><X className="size-3.5" /></button>}
                      </li>
                    ))}
                  </ul>
                  {manage && !full && unplaced.length > 0 && (
                    <Select className="mt-2 h-8 text-xs" value="" onChange={(e) => e.target.value && onAssign(r, e.target.value)} aria-label={t("tripsAdmin.addToRoom")}>
                      <option value="">+ {t("tripsAdmin.addToRoom")}</option>
                      {unplaced.map((x) => <option key={x.id} value={x.id}>{nm(x)}</option>)}
                    </Select>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardBody>
      <Dialog
        open={addOpen}
        onOpenChange={setAddOpen}
        size="sm"
        title={t("tripsAdmin.addRooms")}
        footer={<><Button variant="outline" onClick={() => setAddOpen(false)}>{t("common.cancel")}</Button><Button onClick={() => { addRooms(tripId, hotelId, rt, Math.max(1, count), start); toast.success(t("tripsAdmin.roomsAdded")); setAddOpen(false); }}>{t("common.add")}</Button></>}
      >
        <div className="grid gap-4">
          <Field label={t("bookings.roomType")}><Select value={rt} onChange={(e) => setRt(e.target.value as RoomType)}>{(["double", "triple", "quad"] as const).map((x) => <option key={x} value={x}>{td(`enums.roomType.${x}`)}</option>)}</Select></Field>
          <Field label={t("tripsAdmin.roomCount")}><Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} dir="ltr" /></Field>
          <Field label={t("tripsAdmin.startNo")}><Input type="number" min={1} value={start} onChange={(e) => setStart(Number(e.target.value))} dir="ltr" /></Field>
        </div>
      </Dialog>
    </Card>
  );
}
