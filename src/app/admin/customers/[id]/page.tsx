"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, CalendarPlus, FileUp, MessageSquarePlus, Pencil, Repeat, Send, StickyNote, KeyRound, Phone, Mail, MessageCircle, MapPin, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { bookingMoney, travelerDocOverall } from "@/lib/business";
import { sum } from "@/lib/utils";
import { CITIES } from "@/lib/seed-content";
import { DEMO_PASSWORD } from "@/lib/seed";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Card, CardBody, CardHeader, DL, EmptyState, Tabs, TabPanel } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/form";
import { KpiCard, PageHeader, RequirePerm, useActorName, useLookups } from "@/components/admin/common";
import { BookingStatusBadge, DocStatusBadge, PaymentStatusBadge, TravelStatusBadge } from "@/components/status";
import { CustomerDialog } from "@/components/admin/dialogs/customer-dialog";
import { DocumentPreviewDialog, UploadDocumentDialog } from "@/components/admin/dialogs/document-dialogs";
import type { CommChannel } from "@/lib/types";

export default function CustomerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const exists = useData((s) => s.customers.some((c) => c.id === id));
  const { t } = useI18n();
  return (
    <RequirePerm perm="customers.view">
      {exists ? <Profile id={id} /> : <EmptyState icon={AlertTriangle} title={t("common.notFound")} action={<Button asChild variant="outline"><Link href="/admin/customers">{t("common.goBack")}</Link></Button>} />}
    </RequirePerm>
  );
}

function Profile({ id }: { id: string }) {
  const { t, td, tx, nm, fmt, dir } = useI18n();
  const router = useRouter();
  const state = useData();
  const { can } = usePermissions();
  const lk = useLookups();
  const actorName = useActorName();
  const addCustomerNote = useData((s) => s.addCustomerNote);
  const addCommunication = useData((s) => s.addCommunication);
  const c = state.customers.find((x) => x.id === id)!;
  const bookings = state.bookings.filter((b) => b.customerId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const live = bookings.filter((b) => b.status !== "cancelled");
  const payments = state.payments.filter((p) => p.customerId === id).sort((a, b) => b.date.localeCompare(a.date));
  const travelers = state.travelers.filter((x) => x.customerId === id);
  const docs = state.documents.filter((d) => d.customerId === id).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  const ltv = sum(live, (b) => bookingMoney(state, b).gross);
  const paid = sum(bookings, (b) => bookingMoney(state, b).paid);
  const outstanding = sum(live, (b) => bookingMoney(state, b).remaining);
  const manage = can("customers.manage");

  const [tab, setTab] = React.useState("personal");
  const [edit, setEdit] = React.useState(false);
  const [upload, setUpload] = React.useState(false);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [commOpen, setCommOpen] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [comm, setComm] = React.useState<{ channel: CommChannel; direction: "in" | "out"; summary: string }>({ channel: "call", direction: "out", summary: "" });
  const age = c.dob ? new Date().getFullYear() - Number(c.dob.slice(0, 4)) : undefined;
  const city = CITIES.find((x) => x.key === c.city);

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <Avatar name={c.nameEn} size={44} />
            <span>
              {nm(c)}
              <span className="block text-sm font-normal text-muted">{dir === "rtl" ? c.nameEn : c.nameAr}</span>
            </span>
          </span>
        }
        meta={
          <>
            <Badge tone="neutral"><span className="font-mono" dir="ltr">{c.code}</span></Badge>
            <Badge tone={c.type === "vip" ? "warn" : "info"}>{td(`enums.customerType.${c.type}`)}</Badge>
            {live.length > 1 && <Badge tone="teal" icon={Repeat}>{t("customers.repeat")}</Badge>}
            {live.length === 0 && <Badge tone="neutral">{t("customers.lead")}</Badge>}
          </>
        }
        actions={
          <>
            {manage && <Button variant="outline" onClick={() => setCommOpen(true)}><MessageSquarePlus /> {t("customers.logCommunication")}</Button>}
            {manage && <Button variant="outline" onClick={() => setEdit(true)}><Pencil /> {t("common.edit")}</Button>}
            {can("bookings.manage") && <Button onClick={() => router.push(`/admin/bookings/new?customer=${c.id}`)}><CalendarPlus /> {t("customers.addBooking")}</Button>}
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("customers.bookings")} value={fmt.number(live.length)} hint={bookings.length > live.length ? `${fmt.number(bookings.length - live.length)} ${t("enums.bookingStatus.cancelled")}` : undefined} />
        <KpiCard label={t("customers.lifetimeValue")} value={fmt.money(ltv)} />
        <KpiCard label={t("customers.totalSpent")} value={<span className="text-ok">{fmt.money(paid)}</span>} />
        <KpiCard label={t("portal.outstanding")} value={<span className={outstanding ? "text-bad" : ""}>{fmt.money(outstanding)}</span>} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Tabs
          value={tab}
          onValueChange={setTab}
          tabs={[
            { value: "personal", label: t("customers.tabs.personal") },
            { value: "bookings", label: t("customers.tabs.bookings"), count: bookings.length },
            { value: "payments", label: t("customers.tabs.payments"), count: payments.length },
            { value: "travelers", label: t("customers.tabs.travelers"), count: travelers.length },
            { value: "documents", label: t("customers.tabs.documents"), count: docs.length },
            { value: "notes", label: t("customers.tabs.notes"), count: c.notes.length },
            { value: "communications", label: t("customers.tabs.communications"), count: c.communications.length },
          ]}
        >
          <TabPanel value="personal">
            <Card><CardBody>
              <DL cols={3} items={[
                { label: t("common.nameEn"), value: c.nameEn },
                { label: t("common.nameAr"), value: c.nameAr },
                { label: t("customers.gender"), value: td(`enums.gender.${c.gender}`) },
                { label: t("common.phone"), value: <span dir="ltr">{c.phone}</span> },
                { label: t("common.email"), value: c.email },
                { label: t("customers.nationality"), value: td(`countries.${c.nationality}`) },
                { label: t("customers.dob"), value: c.dob ? `${fmt.date(c.dob)} (${t("common.years", { n: fmt.number(age!) })})` : "" },
                { label: t("customers.nationalId"), value: <span className="font-mono" dir="ltr">{c.nationalId}</span> },
                { label: t("customers.passportNo"), value: <span className="font-mono" dir="ltr">{c.passportNo}</span> },
                { label: t("customers.passportExpiry"), value: c.passportExpiry ? fmt.date(c.passportExpiry) : "" },
                { label: t("common.city"), value: city ? (dir === "rtl" ? city.ar : city.en) : c.city },
                { label: t("common.address"), value: c.address },
                { label: t("customers.type"), value: td(`enums.customerType.${c.type}`) },
                { label: t("customers.source"), value: td(`enums.customerSource.${c.source}`) },
                { label: t("customers.registered"), value: fmt.date(c.registeredAt) },
                { label: t("common.assignedTo"), value: c.assignedTo ? nm(lk.employee.get(c.assignedTo)) : t("common.unassigned") },
              ]} />
            </CardBody></Card>
          </TabPanel>

          <TabPanel value="bookings">
            <Card>
              {bookings.length === 0 ? <EmptyState icon={CalendarPlus} title={t("customers.noBookings")} action={can("bookings.manage") && <Button onClick={() => router.push(`/admin/bookings/new?customer=${c.id}`)}>{t("customers.addBooking")}</Button>} /> : (
                <ul className="divide-y divide-line">
                  {bookings.map((b) => {
                    const m = bookingMoney(state, b);
                    return (
                      <li key={b.id}>
                        <Link href={`/admin/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-canvas/60">
                          <div className="min-w-0">
                            <p className="font-mono text-[13px] font-semibold text-blue-brand" dir="ltr">{b.ref}</p>
                            <p className="text-sm">{tx(lk.pkg.get(b.packageId)?.name)}</p>
                            <p className="text-xs text-muted">{fmt.date(b.departureDate)} · {fmt.number(m.travelers)} {t("bookings.travelers")}</p>
                          </div>
                          <div className="flex items-center gap-4 text-end">
                            <div className="text-sm"><p className="font-semibold tabular">{fmt.money(m.gross)}</p>{m.remaining > 0 && <p className="text-xs text-bad tabular">{t("bookings.remaining")}: {fmt.money(m.remaining)}</p>}</div>
                            <BookingStatusBadge status={b.status} />
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </TabPanel>

          <TabPanel value="payments">
            <Card>
              {payments.length === 0 ? <EmptyState compact title={t("common.noData")} /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-sm">
                    <thead><tr className="border-b border-line bg-canvas/70 text-xs text-muted">
                      <th className="px-4 py-2.5 text-start font-semibold">{t("paymentsAdmin.receipt")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.booking")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("common.date")}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t("paymentsAdmin.kind")}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t("common.amount")}</th>
                      <th className="px-4 py-2.5 text-start font-semibold">{t("common.status")}</th>
                    </tr></thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id} className="border-b border-line/70 last:border-0">
                          <td className="px-4 py-3 font-mono text-xs" dir="ltr">{p.receiptNo}</td>
                          <td className="px-3 py-3 font-mono text-xs" dir="ltr">{lk.booking.get(p.bookingId)?.ref}</td>
                          <td className="px-3 py-3 text-[13px]">{fmt.date(p.date)}</td>
                          <td className="px-3 py-3 text-[13px]">{td(`enums.paymentKind.${p.kind}`)} · {td(`enums.paymentMethod.${p.method}`)}</td>
                          <td className={`px-3 py-3 text-end font-semibold tabular ${p.kind === "refund" ? "text-bad" : ""}`}>{p.kind === "refund" ? "−" : ""}{fmt.money(p.amount)}</td>
                          <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabPanel>

          <TabPanel value="travelers">
            <Card>
              {travelers.length === 0 ? <EmptyState compact icon={Users} title={t("common.noData")} /> : (
                <ul className="divide-y divide-line">
                  {travelers.map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={x.nameEn} size={32} />
                        <div>
                          <p className="text-sm font-medium">{nm(x)}</p>
                          <p className="text-xs text-muted">{td(`enums.relation.${x.relation}`)} · <span className="font-mono" dir="ltr">{x.passportNo}</span> · <Link href={`/admin/bookings/${x.bookingId}`} className="text-blue-brand hover:underline">{lk.booking.get(x.bookingId)?.ref}</Link></p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2"><DocStatusBadge status={travelerDocOverall(state.documents, x)} /><TravelStatusBadge status={x.travelStatus} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </TabPanel>

          <TabPanel value="documents">
            <Card>
              <CardHeader title={t("customers.tabs.documents")} action={can("documents.view") && travelers.length > 0 && <Button size="sm" variant="outline" onClick={() => setUpload(true)}><FileUp /> {t("documents.upload")}</Button>} />
              {docs.length === 0 ? <EmptyState compact title={t("common.noData")} /> : (
                <ul className="divide-y divide-line">
                  {docs.map((d) => (
                    <li key={d.id}>
                      <button type="button" onClick={() => setPreview(d.id)} className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-2.5 text-start hover:bg-canvas/60">
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{td(`enums.docType.${d.type}`)} — {nm(lk.traveler.get(d.travelerId ?? ""))}</span>
                          <span className="block text-xs text-muted">{fmt.date(d.uploadedAt)} · {lk.booking.get(d.bookingId ?? "")?.ref}</span>
                        </span>
                        <DocStatusBadge status={d.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </TabPanel>

          <TabPanel value="notes">
            <Card><CardBody>
              {manage && (
                <div className="mb-5">
                  <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("bookings.notePh")} />
                  <div className="mt-2 flex justify-end"><Button size="sm" disabled={note.trim().length < 2} onClick={() => { addCustomerNote(c.id, note.trim()); setNote(""); toast.success(t("bookings.noteAdded")); }}><Send className="rtl:-scale-x-100" /> {t("bookings.addNote")}</Button></div>
                </div>
              )}
              {c.notes.length === 0 ? <EmptyState compact icon={StickyNote} title={t("bookings.noNotes")} /> : (
                <ul className="space-y-3">{c.notes.map((n) => (
                  <li key={n.id} className="rounded-lg border border-line bg-[#fffdf5] p-3"><p className="text-sm">{n.text}</p><p className="mt-2 text-xs text-muted">{actorName(n.authorId)} · {fmt.relative(n.at)}</p></li>
                ))}</ul>
              )}
            </CardBody></Card>
          </TabPanel>

          <TabPanel value="communications">
            <Card>
              <CardHeader title={t("customers.tabs.communications")} action={manage && <Button size="sm" variant="outline" onClick={() => setCommOpen(true)}><MessageSquarePlus /> {t("customers.logCommunication")}</Button>} />
              {c.communications.length === 0 ? <EmptyState compact title={t("customers.noComms")} /> : (
                <ul className="divide-y divide-line">
                  {c.communications.map((m) => {
                    const Icon = m.channel === "call" ? Phone : m.channel === "email" ? Mail : m.channel === "visit" ? MapPin : MessageCircle;
                    return (
                      <li key={m.id} className="flex gap-3 px-5 py-3">
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-subtle text-ink-soft"><Icon className="size-4" /></span>
                        <div className="min-w-0">
                          <p className="text-sm">{m.summary}</p>
                          <p className="mt-0.5 text-xs text-muted">{td(`enums.commChannel.${m.channel}`)} · {td(`enums.direction.${m.direction}`)} · {actorName(m.employeeId)} · {fmt.dateTime(m.at)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </TabPanel>
        </Tabs>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t("customers.stats")} />
            <CardBody className="space-y-2.5 text-[13px]">
              <div className="flex justify-between"><span className="text-muted">{t("customers.lastContact")}</span><span>{c.communications[0] ? fmt.relative(c.communications[0].at) : "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted">{t("customers.registered")}</span><span>{fmt.date(c.registeredAt)}</span></div>
              <div className="flex justify-between"><span className="text-muted">{t("common.assignedTo")}</span><span>{c.assignedTo ? nm(lk.employee.get(c.assignedTo)) : "—"}</span></div>
            </CardBody>
          </Card>
          {c.email && (
            <Card>
              <CardHeader title={t("customers.portalAccess")} icon={KeyRound} />
              <CardBody className="text-[13px] text-ink-soft">
                <p>{t("customers.portalAccessHint")}</p>
                <p className="mt-2 rounded-md bg-canvas px-3 py-2 font-mono text-xs" dir="ltr">{c.email} / {DEMO_PASSWORD}</p>
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      <CustomerDialog open={edit} onOpenChange={setEdit} customer={c} />
      <UploadDocumentDialog open={upload} onOpenChange={setUpload} customerId={c.id} />
      <DocumentPreviewDialog docId={preview} onOpenChange={(v) => !v && setPreview(null)} />
      <Dialog
        open={commOpen}
        onOpenChange={setCommOpen}
        title={t("customers.logCommunication")}
        footer={<><Button variant="outline" onClick={() => setCommOpen(false)}>{t("common.cancel")}</Button><Button disabled={comm.summary.trim().length < 3} onClick={() => { addCommunication(c.id, { ...comm, summary: comm.summary.trim() }); setComm({ channel: "call", direction: "out", summary: "" }); setCommOpen(false); toast.success(t("customers.commLogged")); }}>{t("common.save")}</Button></>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("customers.channel")}><Select value={comm.channel} onChange={(e) => setComm({ ...comm, channel: e.target.value as CommChannel })}>{(["call", "whatsapp", "email", "visit", "sms"] as const).map((x) => <option key={x} value={x}>{td(`enums.commChannel.${x}`)}</option>)}</Select></Field>
          <Field label={t("customers.direction")}><Select value={comm.direction} onChange={(e) => setComm({ ...comm, direction: e.target.value as "in" | "out" })}><option value="out">{t("enums.direction.out")}</option><option value="in">{t("enums.direction.in")}</option></Select></Field>
          <Field label={t("customers.summary")} className="sm:col-span-2" required><Textarea rows={3} value={comm.summary} onChange={(e) => setComm({ ...comm, summary: e.target.value })} /></Field>
        </div>
      </Dialog>
    </>
  );
}
