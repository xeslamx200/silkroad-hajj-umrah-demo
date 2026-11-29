"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, CalendarDays, Download, Hotel, Info, Plane, PlaneLanding, PlaneTakeoff, Wallet, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { bookingMoney, packageReturnDate } from "@/lib/business";
import { addDays, daysBetween, todayIso, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, DL, EmptyState, Stars } from "@/components/ui/misc";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/status";
import { BookingProgress, ConfirmationDialog, TravelerDocuments } from "@/components/portal/parts";

export default function PortalBookingDetail() {
  const { id } = useParams<{ id: string }>();
  const me = useCustomerSession()!;
  const b = useData((s) => s.bookings.find((x) => x.id === id && x.customerId === me.id));
  const { t } = useI18n();
  if (!b) return <Card><EmptyState icon={AlertTriangle} title={t("common.notFound")} action={<Button asChild variant="outline"><Link href="/portal/bookings">{t("common.goBack")}</Link></Button>} /></Card>;
  return <Detail id={b.id} />;
}

function Detail({ id }: { id: string }) {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const b = state.bookings.find((x) => x.id === id)!;
  const pkg = state.packages.find((p) => p.id === b.packageId)!;
  const money = bookingMoney(state, b);
  const travelers = state.travelers.filter((x) => x.bookingId === id);
  const payments = state.payments.filter((p) => p.bookingId === id).sort((a, c) => c.date.localeCompare(a.date));
  const trip = b.tripId ? state.trips.find((x) => x.id === b.tripId) : undefined;
  const flights = trip ? [state.flights.find((f) => f.id === trip.outboundFlightId), state.flights.find((f) => f.id === trip.returnFlightId)] : [undefined, undefined];
  const mk = state.hotels.find((h) => h.id === pkg.makkahHotelId);
  const md = state.hotels.find((h) => h.id === pkg.madinahHotelId);
  const ret = packageReturnDate(pkg, b.departureDate);
  const days = daysBetween(todayIso(), b.departureDate);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-muted"><Link href="/portal/bookings" className="hover:underline">{t("portal.nav.bookings")}</Link> / <span className="font-mono" dir="ltr">{b.ref}</span></p>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">{tx(pkg.name)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
            <BookingStatusBadge status={b.status} />
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />{fmt.date(b.departureDate)} → {fmt.date(ret)}</span>
            {days >= 0 && b.status !== "cancelled" && <span className="font-medium text-navy-900">{t("overview.inDays", { n: fmt.number(days) })}</span>}
          </div>
        </div>
        <Button variant="outline" onClick={() => setConfirmOpen(true)}><Download /> {t("portal.downloadConfirmation")}</Button>
      </div>

      <Card>
        <CardBody>
          <BookingProgress booking={b} />
          <p className="mt-5 flex items-start justify-center gap-2 text-center text-sm text-ink-soft"><Info className="mt-0.5 size-4 shrink-0 text-blue-brand" /><span><strong>{t("portal.nextStep")}:</strong> {td(`portal.next.${b.status}`)}</span></p>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={t("portal.documentsTitle")} description={t("portal.documentsHint")} />
            <CardBody className="bg-canvas/50"><TravelerDocuments bookingId={id} /></CardBody>
          </Card>

          <Card>
            <CardHeader title={t("portal.itinerary")} icon={CalendarDays} />
            <CardBody>
              <ol className="space-y-4">
                {pkg.itinerary.map((d, i) => (
                  <li key={i} className="flex gap-4">
                    <div className="w-24 shrink-0 text-xs">
                      <p className="font-semibold text-teal-brand-dark">{d.toDay && d.toDay > d.day ? t("details.daysRange", { from: d.day, to: d.toDay }) : t("details.dayN", { n: d.day })}</p>
                      <p className="text-muted">{fmt.dateShort(addDays(b.departureDate, d.day - 1))}</p>
                    </div>
                    <div><p className="text-sm font-semibold">{tx(d.title)}</p><p className="mt-0.5 text-[13px] text-ink-soft">{tx(d.description)}</p></div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("portal.flightInfo")} icon={Plane} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              {flights.map((f, i) => (
                <div key={i} className="rounded-lg border border-line p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">{i === 0 ? <PlaneTakeoff className="size-4" /> : <PlaneLanding className="size-4" />}{i === 0 ? t("enums.flightDirection.outbound") : t("enums.flightDirection.return")}</p>
                  {f ? (
                    <>
                      <p className="mt-2 text-lg font-bold" dir="ltr">{f.from} → {f.to}</p>
                      <p className="text-sm">{f.airline} · <span dir="ltr">{f.flightNo}</span></p>
                      <p className="text-xs text-muted">{fmt.dateTime(f.departAt)}</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 text-lg font-bold" dir="ltr">{i === 0 ? `${pkg.departureAirport} → ${pkg.arrivalAirport}` : `${pkg.returnAirport} → ${pkg.departureAirport}`}</p>
                      <p className="text-sm">{pkg.airline}</p>
                      <p className="text-xs text-muted">{fmt.date(i === 0 ? b.departureDate : ret)} · {t("portal.tbc")}</p>
                    </>
                  )}
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("details.hotels")} icon={Hotel} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              {[[mk, pkg.makkahNights], [md, pkg.madinahNights]].map(([h, n], i) => {
                const hotel = h as typeof mk;
                return hotel ? (
                  <div key={i} className="rounded-lg border border-line p-4">
                    <p className="text-xs text-muted">{td(`enums.city.${hotel.city}`)}</p>
                    <p className="font-semibold">{tx(hotel.name)}</p>
                    <Stars n={hotel.stars} />
                    <p className="mt-1 text-xs text-muted">{t("common.meters", { n: fmt.number(hotel.distanceM) })} {t("common.fromHaram")} · {t("common.nights", { n: fmt.number(n as number) })}</p>
                  </div>
                ) : null;
              })}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title={t("portal.paymentSummary")} icon={Wallet} />
            <CardBody className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-muted">{t("bookings.total")}</span><span className="font-semibold tabular">{fmt.money(money.gross)}</span></div>
              <div className="flex justify-between"><span className="text-muted">{t("portal.paid")}</span><span className="tabular text-ok">{fmt.money(money.paid)}</span></div>
              {money.pending > 0 && <div className="flex justify-between"><span className="text-muted">{t("bookings.pendingAmount")}</span><span className="tabular text-warn">{fmt.money(money.pending)}</span></div>}
              <div className="flex justify-between border-t border-line pt-2.5 text-base font-bold"><span>{t("portal.outstanding")}</span><span className={cn("tabular", money.remaining ? "text-bad" : "text-ok")}>{fmt.money(money.remaining)}</span></div>
              {b.status !== "cancelled" && !money.depositMet && <p className="rounded-md bg-warn-bg px-3 py-2 text-xs text-warn">{t("bookings.depositRequired")}: {fmt.money(money.depositRequired)}</p>}
            </CardBody>
            {payments.length > 0 && (
              <ul className="divide-y divide-line border-t border-line">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-[13px]">
                    <span><span className="block">{td(`enums.paymentKind.${p.kind}`)}</span><span className="block text-xs text-muted">{fmt.date(p.date)}</span></span>
                    <span className="text-end"><span className={cn("block font-semibold tabular", p.kind === "refund" && "text-bad")}>{p.kind === "refund" ? "−" : ""}{fmt.money(p.amount)}</span><PaymentStatusBadge status={p.status} /></span>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-line p-4 text-xs leading-relaxed text-muted">
              <p className="mb-1 font-semibold text-ink">{t("portal.payInstructions")}</p>
              {t("portal.payInstructionsText")}
            </div>
          </Card>

          <Card>
            <CardHeader title={t("portal.yourTravelers")} icon={Users} />
            <ul className="divide-y divide-line">
              {travelers.map((x) => (
                <li key={x.id} className="px-5 py-2.5 text-sm">
                  <p className="font-medium">{nm(x)}</p>
                  <p className="text-xs text-muted">{td(`enums.relation.${x.relation}`)} · <span className="font-mono" dir="ltr">{x.passportNo || "—"}</span></p>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardBody>
              <DL cols={1} items={[
                { label: t("bookings.roomType"), value: td(`enums.roomType.${b.roomType}`) },
                { label: t("bookings.pricePerPerson"), value: fmt.money(b.pricePerPerson) },
                { label: t("bookings.bookingDate"), value: fmt.date(b.createdAt) },
                { label: t("bookings.specialRequests"), value: b.specialRequests },
              ]} />
            </CardBody>
          </Card>
        </div>
      </div>
      <ConfirmationDialog bookingId={id} open={confirmOpen} onOpenChange={setConfirmOpen} />
    </div>
  );
}
