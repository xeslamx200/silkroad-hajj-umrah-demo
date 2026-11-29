"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRightLeft, Ban, CheckCircle2, ChevronDown, Circle, CreditCard, ExternalLink, FileUp, MoreHorizontal, Pencil,
  Printer, Trash2, UserCheck, UserPlus, XCircle, AlertTriangle, ShieldCheck, Route, Send, Plane, Hotel, Wallet, StickyNote,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import {
  bookingDocSummary, bookingMoney, confirmationChecks, packageReturnDate, passportValidForTrip, travelerDocStatuses, travelerRooms,
} from "@/lib/business";
import { daysBetween, todayIso, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, DL, Dropdown, DropdownItem, DropdownLabel, DropdownSeparator, EmptyState, Progress, Tabs, TabPanel, Badge, Avatar, Tooltip } from "@/components/ui/misc";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader, RequirePerm, useActorName, useLookups, PersonCell } from "@/components/admin/common";
import { BookingStatusBadge, DocStatusBadge, PaymentStatusBadge, TravelStatusBadge, bookingStatusMeta } from "@/components/status";
import { PaymentDialog } from "@/components/admin/dialogs/payment-dialog";
import { TravelerDialog } from "@/components/admin/dialogs/traveler-dialog";
import { CancelBookingDialog } from "@/components/admin/dialogs/cancel-dialog";
import { DocumentPreviewDialog, UploadDocumentDialog } from "@/components/admin/dialogs/document-dialogs";
import { Logo } from "@/components/brand/logo";
import type { BookingStatus, DocType, RoomType, Traveler } from "@/lib/types";

const FLOW: BookingStatus[] = ["new", "under_review", "waiting_documents", "waiting_payment", "confirmed", "completed"];

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const exists = useData((s) => s.bookings.some((b) => b.id === id));
  const { t } = useI18n();
  return (
    <RequirePerm perm="bookings.view">
      {exists ? (
        <BookingDetail id={id} />
      ) : (
        <EmptyState icon={AlertTriangle} title={t("common.notFound")} description={t("common.notFoundHint")} action={<Button asChild variant="outline"><Link href="/admin/bookings">{t("common.goBack")}</Link></Button>} />
      )}
    </RequirePerm>
  );
}

function BookingDetail({ id }: { id: string }) {
  const i18n = useI18n();
  const { t, td, tx, nm, fmt } = i18n;
  const state = useData();
  const { can } = usePermissions();
  const lk = useLookups();
  const actorName = useActorName();
  const setBookingStatus = useData((s) => s.setBookingStatus);
  const assignBooking = useData((s) => s.assignBooking);
  const addBookingNote = useData((s) => s.addBookingNote);
  const verifyTraveler = useData((s) => s.verifyTraveler);
  const removeTraveler = useData((s) => s.removeTraveler);

  const b = state.bookings.find((x) => x.id === id)!;
  const customer = lk.customer.get(b.customerId);
  const pkg = lk.pkg.get(b.packageId);
  const trip = b.tripId ? lk.trip.get(b.tripId) : undefined;
  const travelers = state.travelers.filter((x) => x.bookingId === id);
  const docs = state.documents.filter((d) => d.bookingId === id);
  const payments = state.payments.filter((p) => p.bookingId === id).sort((a, c) => c.date.localeCompare(a.date));
  const money = bookingMoney(state, b);
  const docSum = bookingDocSummary(state, id);
  const checks = confirmationChecks(state, b);
  const returnDate = pkg ? packageReturnDate(pkg, b.departureDate) : b.departureDate;
  const daysLeft = daysBetween(todayIso(), b.departureDate);
  const manage = can("bookings.manage");
  const locked = b.status === "cancelled" || b.status === "completed";

  const [tab, setTab] = React.useState("overview");
  const [payOpen, setPayOpen] = React.useState(false);
  const [travOpen, setTravOpen] = React.useState(false);
  const [editTrav, setEditTrav] = React.useState<Traveler | undefined>();
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [uploadFor, setUploadFor] = React.useState<{ travelerId?: string; type?: DocType } | null>(null);
  const [previewId, setPreviewId] = React.useState<string | null>(null);
  const [removeId, setRemoveId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");

  const changeStatus = (to: BookingStatus) => {
    const res = setBookingStatus(id, to);
    if (!res.ok) {
      if (res.checks) {
        toast.error(t("bookings.checksFailed"), {
          description: res.checks.filter((c) => !c.ok).map((c) => td(`bookings.checks.${c.key}`, c.params)).join(" · "),
        });
      } else toast.error(td(`errors.${res.error}`));
      return;
    }
    toast.success(t("bookings.statusUpdated", { status: td(`enums.bookingStatus.${to}`) }));
  };

  const sales = state.employees.filter((e) => e.active && (e.role === "sales" || e.role === "manager"));
  const allOk = checks.every((c) => c.ok);

  const timelineText = (ev: (typeof b.timeline)[number]) => {
    const p = ev.params ?? {};
    return td(`timeline.${ev.type}`, {
      ...p,
      source: p.source ? td(`enums.customerSource.${p.source}`) : "",
      employee: p.employee ? nm(lk.employee.get(String(p.employee))) || t("common.unassigned") : t("common.unassigned"),
      from: p.from ? td(`enums.bookingStatus.${p.from}`) : "",
      to: p.to ? td(`enums.bookingStatus.${p.to}`) : "",
      amount: typeof p.amount === "number" ? fmt.money(p.amount) : "",
      kind: p.kind ? td(`enums.paymentKind.${p.kind}`) : t("enums.paymentKind.installment"),
      doc: p.doc ? td(`enums.docType.${p.doc}`) : "",
    });
  };

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3"><span className="font-mono" dir="ltr">{b.ref}</span><BookingStatusBadge status={b.status} /></span>}
        description={`${nm(customer)} · ${tx(pkg?.name)} · ${fmt.date(b.departureDate)}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()}><Printer /> {t("common.print")}</Button>
            {can("payments.manage") && b.status !== "cancelled" && (
              <Button variant="outline" onClick={() => setPayOpen(true)}><CreditCard /> {t("bookings.recordPayment")}</Button>
            )}
            {manage && !locked && (
              <Dropdown
                trigger={<Button variant="primary"><ArrowRightLeft /> {t("bookings.changeStatus")} <ChevronDown className="size-3.5 opacity-70" /></Button>}
              >
                <DropdownLabel>{t("bookings.changeStatus")}</DropdownLabel>
                {FLOW.filter((s) => s !== b.status && (s !== "completed" || b.status === "confirmed")).map((s) => {
                  const Icon = bookingStatusMeta[s].icon;
                  return (
                    <DropdownItem key={s} icon={Icon} onSelect={() => changeStatus(s)}>
                      {s === "confirmed" ? t("bookings.confirmBooking") : t("bookings.moveTo", { status: td(`enums.bookingStatus.${s}`) })}
                      {s === "confirmed" && !allOk && <AlertTriangle className="ms-auto size-3.5 text-warn" />}
                    </DropdownItem>
                  );
                })}
                {can("bookings.cancel") && (
                  <>
                    <DropdownSeparator />
                    <DropdownItem icon={Ban} tone="danger" onSelect={() => setCancelOpen(true)}>{t("bookings.cancelBooking")}</DropdownItem>
                  </>
                )}
              </Dropdown>
            )}
            {manage && !locked && (
              <Dropdown trigger={<Button variant="outline" size="icon" aria-label={t("common.more")}><MoreHorizontal /></Button>}>
                <DropdownItem icon={Pencil} onSelect={() => setEditOpen(true)}>{t("bookings.editBooking")}</DropdownItem>
                <DropdownItem icon={UserPlus} onSelect={() => { setEditTrav(undefined); setTravOpen(true); }}>{t("bookings.addTraveler")}</DropdownItem>
                <DropdownItem icon={FileUp} onSelect={() => setUploadFor({})}>{t("documents.upload")}</DropdownItem>
                <DropdownSeparator />
                <DropdownLabel>{t("bookings.assignEmployee")}</DropdownLabel>
                {sales.map((e) => (
                  <DropdownItem key={e.id} icon={b.assignedTo === e.id ? CheckCircle2 : Circle} onSelect={() => { assignBooking(id, e.id); toast.success(t("bookings.assignedTo", { name: nm(e) })); }}>
                    {nm(e)}
                  </DropdownItem>
                ))}
              </Dropdown>
            )}
          </>
        }
      />

      {/* Print-only summary */}
      <div className="hidden print:block">
        <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
          <Logo variant="light" height={70} />
          <div className="text-end text-sm">
            <p className="text-lg font-bold">{t("bookings.printTitle")}</p>
            <p dir="ltr">{b.ref}</p>
            <p className="text-muted">{t("bookings.printedOn", { date: fmt.dateTime(new Date()) })}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Tabs
            value={tab}
            onValueChange={setTab}
            tabs={[
              { value: "overview", label: t("bookings.tabs.overview") },
              { value: "travelers", label: t("bookings.tabs.travelers"), count: travelers.length },
              { value: "documents", label: t("bookings.tabs.documents"), count: docSum.required - docSum.approved || undefined },
              { value: "payments", label: t("bookings.tabs.payments"), count: payments.length },
              { value: "package", label: t("bookings.tabs.package") },
              { value: "timeline", label: t("bookings.tabs.timeline") },
              { value: "notes", label: t("bookings.tabs.notes"), count: b.notes.length },
            ]}
          >
            <TabPanel value="overview">
              <Card>
                <CardBody>
                  <DL
                    cols={3}
                    items={[
                      { label: t("bookings.ref"), value: <span className="font-mono" dir="ltr">{b.ref}</span> },
                      { label: t("bookings.bookingDate"), value: fmt.dateTime(b.createdAt) },
                      { label: t("bookings.source"), value: td(`enums.customerSource.${b.source}`) },
                      { label: t("bookings.package"), value: pkg ? <Link className="text-blue-brand hover:underline" href={`/admin/packages/${pkg.id}`}>{tx(pkg.name)}</Link> : "—" },
                      { label: t("bookings.departure"), value: <>{fmt.date(b.departureDate)} <span className="text-xs text-muted">({fmt.hijri(b.departureDate)})</span></> },
                      { label: t("listing.return"), value: fmt.date(returnDate) },
                      { label: t("bookings.roomType"), value: td(`enums.roomType.${b.roomType}`) },
                      { label: t("bookings.pricePerPerson"), value: fmt.money(b.pricePerPerson) },
                      { label: t("bookings.discount"), value: b.discount ? fmt.money(b.discount) : "—" },
                      { label: t("bookings.travelers"), value: fmt.number(travelers.length) },
                      { label: t("bookings.assigned"), value: b.assignedTo ? nm(lk.employee.get(b.assignedTo)) : <span className="text-warn">{t("common.unassigned")}</span> },
                      { label: t("bookings.tripInfo"), value: trip ? <Link className="text-blue-brand hover:underline" href={`/admin/trips/${trip.id}`}>{trip.code}</Link> : <span className="text-muted">{t("bookings.notAssignedToTrip")}</span> },
                      { label: t("bookings.specialRequests"), value: b.specialRequests, full: true },
                    ]}
                  />
                </CardBody>
              </Card>
              {b.cancellation && (
                <Card className="mt-4 border-bad/30">
                  <CardHeader title={t("bookings.cancellationInfo")} icon={XCircle} />
                  <CardBody>
                    <DL cols={3} items={[
                      { label: t("common.date"), value: fmt.dateTime(b.cancellation.at) },
                      { label: t("bookings.cancelRefund"), value: fmt.money(b.cancellation.refundAmount) },
                      { label: t("bookings.cancelFee"), value: fmt.money(b.cancellation.feeRetained) },
                      { label: t("bookings.cancelReason"), value: b.cancellation.reason, full: true },
                    ]} />
                  </CardBody>
                </Card>
              )}
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader title={t("bookings.tabs.travelers")} icon={UserCheck} action={<button className="cursor-pointer text-xs text-blue-brand hover:underline" onClick={() => setTab("travelers")}>{t("common.viewAll")}</button>} />
                  <ul className="divide-y divide-line">
                    {travelers.slice(0, 5).map((x) => (
                      <li key={x.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm">
                        <PersonCell name={nm(x)} sub={td(`enums.relation.${x.relation}`)} />
                        {x.verified ? <ShieldCheck className="size-4 text-ok" aria-label={t("travelers.verified")} /> : null}
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card>
                  <CardHeader title={t("bookings.docProgress")} icon={FileUp} action={<button className="cursor-pointer text-xs text-blue-brand hover:underline" onClick={() => setTab("documents")}>{t("common.viewAll")}</button>} />
                  <CardBody>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-bold tabular">{fmt.number(docSum.approved)}<span className="text-base text-muted"> / {fmt.number(docSum.required)}</span></span>
                      <span className="text-xs text-muted">{t("enums.docStatus.approved")}</span>
                    </div>
                    <Progress className="mt-3" value={docSum.required ? (docSum.approved / docSum.required) * 100 : 0} tone={docSum.complete ? "ok" : "warn"} />
                    <div className="mt-4 flex flex-wrap gap-2">
                      {docSum.missing > 0 && <Badge tone="bad">{t("enums.docStatus.missing")}: {fmt.number(docSum.missing)}</Badge>}
                      {docSum.pending > 0 && <Badge tone="warn">{t("enums.docStatus.under_review")}: {fmt.number(docSum.pending)}</Badge>}
                      {docSum.rejected > 0 && <Badge tone="bad">{t("enums.docStatus.rejected")}: {fmt.number(docSum.rejected)}</Badge>}
                    </div>
                  </CardBody>
                </Card>
              </div>
            </TabPanel>

            <TabPanel value="travelers">
              <Card>
                <CardHeader
                  title={t("bookings.tabs.travelers")}
                  action={manage && !locked && <Button size="sm" onClick={() => { setEditTrav(undefined); setTravOpen(true); }}><UserPlus /> {t("bookings.addTraveler")}</Button>}
                />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-sm">
                    <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
                      <th className="px-4 py-2.5 text-start font-semibold">{t("travelers.name")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.relation")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.passport")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.docs")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.room")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("travelers.travelStatus")}</th>
                      <th className="px-3 py-2.5" />
                    </tr></thead>
                    <tbody>
                      {travelers.map((x) => {
                        const ds = travelerDocStatuses(state.documents, x);
                        const pvOk = passportValidForTrip(x, returnDate, state.settings.passportMinValidityMonths);
                        const rooms = travelerRooms(state.rooms, x.id);
                        return (
                          <tr key={x.id} className="border-b border-line/70 last:border-0">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <PersonCell name={nm(x)} sub={`${td(`enums.gender.${x.gender}`)} · ${t("travelers.age", { n: fmt.number(new Date().getFullYear() - Number(x.dob.slice(0, 4))) })}`} />
                                {x.verified && <Tooltip content={t("travelers.verified")}><ShieldCheck className="size-4 shrink-0 text-ok" /></Tooltip>}
                              </div>
                              {x.specialNeeds && <p className="mt-1 text-xs text-warn">{x.specialNeeds}</p>}
                            </td>
                            <td className="px-3 py-3 text-[13px]">{td(`enums.relation.${x.relation}`)}</td>
                            <td className="px-3 py-3">
                              <span className="font-mono text-xs" dir="ltr">{x.passportNo || "—"}</span>
                              <p className={cn("text-xs", pvOk ? "text-muted" : "font-medium text-bad")}>
                                {x.passportExpiry ? fmt.date(x.passportExpiry) : "—"}
                                {!pvOk && <span className="block">{t("travelers.passportWarning", { months: state.settings.passportMinValidityMonths })}</span>}
                              </p>
                            </td>
                            <td className="px-3 py-3"><div className="flex flex-wrap gap-1">{ds.map((d) => <Tooltip key={d.type} content={`${td(`enums.docType.${d.type}`)}: ${td(`enums.docStatus.${d.status}`)}`}><span className={cn("size-2.5 rounded-full", d.status === "approved" ? "bg-ok" : d.status === "missing" || d.status === "rejected" ? "bg-bad" : "bg-orange-brand")} /></Tooltip>)}</div></td>
                            <td className="px-3 py-3 text-xs text-ink-soft">{rooms.length ? rooms.map((r) => `${tx(lk.hotel.get(r.hotelId)?.name).split(" ").slice(-1)[0]} #${r.roomNo}`).join(" · ") : "—"}</td>
                            <td className="px-3 py-3"><TravelStatusBadge status={x.travelStatus} /></td>
                            <td className="px-3 py-3 text-end">
                              {(manage || can("travelers.manage")) && (
                                <Dropdown trigger={<Button variant="ghost" size="icon-sm" aria-label={t("common.actions")}><MoreHorizontal /></Button>}>
                                  <DropdownItem icon={Pencil} onSelect={() => { setEditTrav(x); setTravOpen(true); }}>{t("common.edit")}</DropdownItem>
                                  <DropdownItem icon={ShieldCheck} onSelect={() => { verifyTraveler(x.id, !x.verified); toast.success(x.verified ? t("common.success") : t("travelers.verifiedToast")); }}>
                                    {x.verified ? t("travelers.unverify") : t("travelers.verify")}
                                  </DropdownItem>
                                  <DropdownItem icon={FileUp} onSelect={() => setUploadFor({ travelerId: x.id })}>{t("documents.upload")}</DropdownItem>
                                  {!locked && (
                                    <>
                                      <DropdownSeparator />
                                      <DropdownItem icon={Trash2} tone="danger" onSelect={() => setRemoveId(x.id)}>{t("bookings.removeTraveler")}</DropdownItem>
                                    </>
                                  )}
                                </Dropdown>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {travelers.length === 0 && <EmptyState compact title={t("bookings.noTravelers")} />}
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="documents">
              <div className="space-y-4">
                {travelers.map((x) => (
                  <Card key={x.id}>
                    <CardHeader title={nm(x)} description={td(`enums.relation.${x.relation}`)} action={can("documents.view") && <Button size="sm" variant="outline" onClick={() => setUploadFor({ travelerId: x.id })}><FileUp /> {t("common.upload")}</Button>} />
                    <div className="grid gap-px bg-line sm:grid-cols-3">
                      {travelerDocStatuses(state.documents, x).map((d) => (
                        <div key={d.type} className="flex items-center justify-between gap-2 bg-white px-5 py-3">
                          <div>
                            <p className="text-[13px] font-medium">{td(`enums.docType.${d.type}`)}</p>
                            {d.doc && <button className="cursor-pointer text-xs text-blue-brand hover:underline" onClick={() => setPreviewId(d.doc!.id)}>{t("common.preview")}</button>}
                            {!d.doc && <button className="cursor-pointer text-xs text-blue-brand hover:underline" onClick={() => setUploadFor({ travelerId: x.id, type: d.type })}>{t("common.upload")}</button>}
                          </div>
                          <DocStatusBadge status={d.status} />
                        </div>
                      ))}
                    </div>
                    {docs.filter((d) => d.travelerId === x.id && !["passport", "photo", "national_id"].includes(d.type)).length > 0 && (
                      <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
                        {docs.filter((d) => d.travelerId === x.id && !["passport", "photo", "national_id"].includes(d.type)).map((d) => (
                          <button key={d.id} onClick={() => setPreviewId(d.id)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs hover:bg-subtle">
                            {d.type === "ticket" ? <Plane className="size-3.5" /> : <FileUp className="size-3.5" />}{td(`enums.docType.${d.type}`)}
                          </button>
                        ))}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </TabPanel>

            <TabPanel value="payments">
              <Card>
                <CardHeader
                  title={t("bookings.tabs.payments")}
                  action={can("payments.manage") && b.status !== "cancelled" && <Button size="sm" onClick={() => setPayOpen(true)}><CreditCard /> {t("bookings.recordPayment")}</Button>}
                />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-sm">
                    <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
                      <th className="px-4 py-2.5 text-start font-semibold">{t("paymentsAdmin.receipt")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("common.date")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.kind")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.method")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.txRef")}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t("common.amount")}</th>
                      <th className="px-4 py-2.5 text-start font-semibold">{t("common.status")}</th>
                    </tr></thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id} className="border-b border-line/70 last:border-0">
                          <td className="px-4 py-3 font-mono text-xs" dir="ltr">{p.receiptNo}</td>
                          <td className="px-3 py-3 text-[13px]">{fmt.date(p.date)}</td>
                          <td className="px-3 py-3 text-[13px]">{td(`enums.paymentKind.${p.kind}`)}</td>
                          <td className="px-3 py-3 text-[13px]">{td(`enums.paymentMethod.${p.method}`)}</td>
                          <td className="px-3 py-3 font-mono text-xs text-muted" dir="ltr">{p.txRef}</td>
                          <td className={cn("px-3 py-3 text-end font-semibold tabular", p.kind === "refund" ? "text-bad" : "text-ink")}>{p.kind === "refund" ? "−" : ""}{fmt.money(p.amount)}</td>
                          <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {payments.length === 0 && <EmptyState compact icon={Wallet} title={t("common.noData")} />}
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="package">
              {pkg && (
                <Card>
                  <CardHeader title={tx(pkg.name)} description={`${td(`enums.packageCategory.${pkg.category}`)} · ${td(`enums.tier.${pkg.tier}`)}`} action={<Button asChild size="sm" variant="outline"><Link href={`/packages/${pkg.id}`} target="_blank"><ExternalLink /> {t("packagesAdmin.viewOnSite")}</Link></Button>} />
                  <CardBody>
                    <DL cols={3} items={[
                      { label: t("details.duration"), value: t("common.days", { n: fmt.number(pkg.durationDays) }) },
                      { label: t("details.airline"), value: pkg.airline },
                      { label: t("details.makkahHotel"), value: `${tx(lk.hotel.get(pkg.makkahHotelId)?.name)} · ${t("common.nights", { n: fmt.number(pkg.makkahNights) })}` },
                      { label: t("details.madinahHotel"), value: `${tx(lk.hotel.get(pkg.madinahHotelId)?.name)} · ${t("common.nights", { n: fmt.number(pkg.madinahNights) })}` },
                      { label: t("bookings.departure"), value: fmt.date(b.departureDate) },
                      { label: t("listing.return"), value: fmt.date(returnDate) },
                    ]} />
                    <h4 className="mb-3 mt-6 text-sm font-semibold">{t("details.itinerary")}</h4>
                    <ol className="space-y-2">
                      {pkg.itinerary.map((d, i) => (
                        <li key={i} className="flex gap-3 text-sm"><span className="w-20 shrink-0 text-xs font-semibold text-teal-brand-dark">{d.toDay && d.toDay > d.day ? t("details.daysRange", { from: d.day, to: d.toDay }) : t("details.dayN", { n: d.day })}</span><span>{tx(d.title)}</span></li>
                      ))}
                    </ol>
                  </CardBody>
                </Card>
              )}
            </TabPanel>

            <TabPanel value="timeline">
              <Card>
                <CardBody>
                  <ol className="relative space-y-5 ps-6 before:absolute before:inset-y-1 before:start-[7px] before:w-px before:bg-line">
                    {[...b.timeline].reverse().map((ev) => (
                      <li key={ev.id} className="relative">
                        <span className={cn("absolute -start-6 top-1 size-[15px] rounded-full border-[3px] border-white", ev.type === "status_changed" ? "bg-navy-900" : ev.type.includes("payment") || ev.type.includes("refund") ? "bg-ok" : ev.type.includes("document") ? "bg-orange-brand" : "bg-blue-brand")} />
                        <p className="text-sm text-ink">{timelineText(ev)}</p>
                        <p className="mt-0.5 text-xs text-muted">{fmt.dateTime(ev.at)} · {t("timeline.by", { name: actorName(ev.actor) })}</p>
                      </li>
                    ))}
                  </ol>
                </CardBody>
              </Card>
            </TabPanel>

            <TabPanel value="notes">
              <Card>
                <CardBody>
                  {manage && (
                    <div className="mb-5">
                      <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("bookings.notePh")} />
                      <div className="mt-2 flex justify-end">
                        <Button size="sm" disabled={note.trim().length < 2} onClick={() => { addBookingNote(id, note.trim()); setNote(""); toast.success(t("bookings.noteAdded")); }}>
                          <Send className="rtl:-scale-x-100" /> {t("bookings.addNote")}
                        </Button>
                      </div>
                    </div>
                  )}
                  {b.notes.length === 0 ? (
                    <EmptyState compact icon={StickyNote} title={t("bookings.noNotes")} />
                  ) : (
                    <ul className="space-y-3">
                      {b.notes.map((n) => (
                        <li key={n.id} className="rounded-lg border border-line bg-[#fffdf5] p-3">
                          <p className="text-sm leading-relaxed">{n.text}</p>
                          <p className="mt-2 flex items-center gap-2 text-xs text-muted"><Avatar name={actorName(n.authorId)} size={18} />{actorName(n.authorId)} · {fmt.relative(n.at)}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
            </TabPanel>
          </Tabs>
        </div>

        {/* ---------------- Side panel ---------------- */}
        <div className="space-y-4">
          {b.status !== "cancelled" && b.status !== "completed" && (
            <Card className={allOk ? "border-ok/30" : ""}>
              <CardHeader title={t("bookings.readiness")} description={t("bookings.readinessHint")} />
              <ul className="space-y-2.5 px-5 py-4">
                {checks.map((c) => (
                  <li key={c.key} className="flex items-start gap-2.5 text-[13px]">
                    {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-bad" />}
                    <span className={c.ok ? "text-ink-soft" : "font-medium text-ink"}>{td(`bookings.checks.${c.key}`, c.params)}</span>
                  </li>
                ))}
              </ul>
              {manage && b.status !== "confirmed" && (
                <div className="border-t border-line p-4">
                  <Button className="w-full" variant={allOk ? "success" : "outline"} disabled={!allOk} onClick={() => changeStatus("confirmed")}>
                    <CheckCircle2 /> {t("bookings.confirmBooking")}
                  </Button>
                </div>
              )}
              {manage && b.status === "confirmed" && daysLeft < 0 && (
                <div className="border-t border-line p-4">
                  <Button className="w-full" variant="primary" onClick={() => changeStatus("completed")}>{t("bookings.markCompleted")}</Button>
                </div>
              )}
            </Card>
          )}

          <Card>
            <CardHeader title={t("bookings.financial")} icon={Wallet} />
            <CardBody className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-muted">{t("bookings.pricePerPerson")} × {fmt.number(money.travelers)}</span><span className="tabular">{fmt.money(b.pricePerPerson * money.travelers)}</span></div>
              {b.discount > 0 && <div className="flex justify-between"><span className="text-muted">{t("bookings.discount")}</span><span className="tabular text-ok">−{fmt.money(b.discount)}</span></div>}
              <div className="flex justify-between border-t border-line pt-2.5 font-semibold"><span>{t("bookings.total")}</span><span className="tabular">{fmt.money(money.gross)}</span></div>
              <div className="flex justify-between"><span className="text-muted">{t("bookings.paid")}</span><span className="tabular text-ok">{fmt.money(money.paid)}</span></div>
              {money.pending > 0 && <div className="flex justify-between"><span className="text-muted">{t("bookings.pendingAmount")}</span><span className="tabular text-warn">{fmt.money(money.pending)}</span></div>}
              <div className="flex justify-between text-base font-bold"><span>{t("bookings.remaining")}</span><span className={cn("tabular", money.remaining > 0 ? "text-bad" : "text-ok")}>{fmt.money(money.remaining)}</span></div>
              {b.status !== "cancelled" && (
                <>
                  <Progress value={money.gross ? (money.paid / money.gross) * 100 : 0} tone={money.remaining === 0 ? "ok" : "info"} className="mt-1" />
                  <p className="text-xs text-muted">{t("bookings.depositRequired")}: {fmt.money(money.depositRequired)} {money.depositMet && <CheckCircle2 className="inline size-3.5 text-ok" />}</p>
                </>
              )}
            </CardBody>
          </Card>

          {customer && (
            <Card>
              <CardHeader title={t("bookings.customerInfo")} />
              <CardBody className="space-y-3">
                <PersonCell name={nm(customer)} sub={customer.code} href={can("customers.view") ? `/admin/customers/${customer.id}` : undefined} />
                <dl className="space-y-1.5 text-[13px]">
                  <div className="flex justify-between gap-3"><dt className="text-muted">{t("common.phone")}</dt><dd dir="ltr">{customer.phone}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted">{t("common.email")}</dt><dd className="truncate" dir="ltr">{customer.email || "—"}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted">{t("customers.type")}</dt><dd>{td(`enums.customerType.${customer.type}`)}</dd></div>
                </dl>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title={t("bookings.tripInfo")} icon={Route} />
            <CardBody className="text-[13px]">
              {trip ? (
                <div className="space-y-1.5">
                  <Link href={`/admin/trips/${trip.id}`} className="font-semibold text-blue-brand hover:underline">{trip.code}</Link>
                  <p className="text-muted">{fmt.date(trip.departureDate)} → {fmt.date(trip.returnDate)}</p>
                  <p className="flex items-center gap-1.5 text-muted"><Hotel className="size-3.5" />{tx(lk.hotel.get(trip.makkahHotelId)?.name)}</p>
                </div>
              ) : (
                <p className="text-muted">{t("bookings.notAssignedToTrip")}</p>
              )}
              {b.status !== "cancelled" && daysLeft >= 0 && <p className="mt-3 rounded-md bg-canvas px-3 py-2 font-medium">{t("overview.inDays", { n: fmt.number(daysLeft) })}</p>}
            </CardBody>
          </Card>
        </div>
      </div>

      <PaymentDialog open={payOpen} onOpenChange={setPayOpen} bookingId={id} />
      <TravelerDialog open={travOpen} onOpenChange={setTravOpen} bookingId={id} traveler={editTrav} />
      <CancelBookingDialog open={cancelOpen} onOpenChange={setCancelOpen} bookingId={id} />
      <EditBookingDialog open={editOpen} onOpenChange={setEditOpen} bookingId={id} />
      <UploadDocumentDialog open={!!uploadFor} onOpenChange={(v) => !v && setUploadFor(null)} bookingId={id} travelerId={uploadFor?.travelerId} type={uploadFor?.type} />
      <DocumentPreviewDialog docId={previewId} onOpenChange={(v) => !v && setPreviewId(null)} />
      <ConfirmDialog
        open={!!removeId}
        onOpenChange={(v) => !v && setRemoveId(null)}
        title={t("bookings.removeTraveler")}
        description={t("bookings.removeTravelerConfirm")}
        confirmLabel={t("common.remove")}
        onConfirm={() => {
          const r = removeTraveler(removeId!);
          if (!r.ok) toast.error(td(`errors.${r.error}`));
          else toast.success(t("common.success"));
          setRemoveId(null);
        }}
      />
    </>
  );
}

type EditProps = { open: boolean; onOpenChange: (v: boolean) => void; bookingId: string };

function EditBookingDialog(props: EditProps) {
  return props.open ? <EditBookingBody {...props} /> : null;
}

function EditBookingBody({ open, onOpenChange, bookingId }: EditProps) {
  const { t, td, fmt } = useI18n();
  const state = useData();
  const updateBooking = useData((s) => s.updateBooking);
  const b = state.bookings.find((x) => x.id === bookingId)!;
  const pkg = state.packages.find((p) => p.id === b.packageId)!;
  const [roomType, setRoomType] = React.useState<RoomType>(b.roomType);
  const [discount, setDiscount] = React.useState(String(b.discount));
  const [dep, setDep] = React.useState(b.departureDate);
  const [req, setReq] = React.useState(b.specialRequests ?? "");
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("bookings.editBooking")}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button onClick={() => {
            const r = updateBooking(bookingId, { roomType, discount: Number(discount) || 0, departureDate: dep, specialRequests: req });
            if (!r.ok) { toast.error(td(`errors.${r.error}`)); return; }
            toast.success(t("bookings.saved"));
            onOpenChange(false);
          }}>{t("common.saveChanges")}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("bookings.roomType")}>
          <Select value={roomType} onChange={(e) => setRoomType(e.target.value as RoomType)}>
            {(["double", "triple", "quad"] as RoomType[]).map((r) => <option key={r} value={r}>{td(`enums.roomType.${r}`)} — {fmt.money(pkg.prices[r])}</option>)}
          </Select>
        </Field>
        <Field label={t("bookings.discount")}>
          <Input type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} dir="ltr" />
        </Field>
        <Field label={t("bookings.departure")} className="sm:col-span-2">
          <Select value={dep} onChange={(e) => setDep(e.target.value)}>
            {pkg.departures.map((d) => <option key={d.id} value={d.date}>{fmt.date(d.date)}</option>)}
          </Select>
        </Field>
        <Field label={t("bookings.specialRequests")} className="sm:col-span-2">
          <Textarea rows={3} value={req} onChange={(e) => setReq(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
