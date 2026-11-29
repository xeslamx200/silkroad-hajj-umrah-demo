"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileUp, FileClock, FileX2, IdCard, FileCheck2, Files } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { packageReturnDate, passportValidForTrip, travelerDocStatuses } from "@/lib/business";
import { daysBetween, todayIso, addDays } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Badge, Tabs, TabPanel } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/data-table";
import { KpiCard, PageHeader, PersonCell, RequirePerm, useActorName, useLookups } from "@/components/admin/common";
import { DocStatusBadge } from "@/components/status";
import { DocumentPreviewDialog, UploadDocumentDialog } from "@/components/admin/dialogs/document-dialogs";
import type { DocType, DocumentRecord } from "@/lib/types";

const TYPES: DocType[] = ["passport", "national_id", "photo", "visa", "ticket", "booking_confirmation", "receipt", "other"];

export default function DocumentsPage() {
  return (
    <RequirePerm perm="documents.view">
      <React.Suspense fallback={null}>
        <Documents />
      </React.Suspense>
    </RequirePerm>
  );
}

function Documents() {
  const { t, td, nm, fmt } = useI18n();
  const params = useSearchParams();
  const state = useData();
  const { can } = usePermissions();
  const lk = useLookups();
  const actor = useActorName();
  const [tab, setTab] = React.useState(params.get("tab") ?? (params.get("status") ? "all" : "queue"));
  const [type, setType] = React.useState<DocType | "">("");
  const [status, setStatus] = React.useState(params.get("status") ?? "");
  const [preview, setPreview] = React.useState<string | null>(params.get("doc"));
  const [upload, setUpload] = React.useState<{ travelerId?: string; type?: DocType } | null>(null);
  const today = todayIso();

  const queue = state.documents.filter((d) => d.status === "uploaded" || d.status === "under_review");
  const all = state.documents.filter((d) => (!type || d.type === type) && (!status || d.status === status));

  const activeBookings = state.bookings.filter((b) => !["cancelled", "completed"].includes(b.status));
  const activeIds = new Set(activeBookings.map((b) => b.id));
  const missing = React.useMemo(() => {
    const out: { key: string; travelerId: string; type: DocType; bookingId: string; status: "missing" | "rejected" }[] = [];
    for (const x of state.travelers) {
      if (!activeIds.has(x.bookingId)) continue;
      for (const s of travelerDocStatuses(state.documents, x)) {
        if (s.status === "missing" || s.status === "rejected") out.push({ key: `${x.id}-${s.type}`, travelerId: x.id, type: s.type, bookingId: x.bookingId, status: s.status });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.travelers, state.documents, state.bookings]);

  const expiring = React.useMemo(() => {
    return state.travelers
      .filter((x) => activeIds.has(x.bookingId))
      .map((x) => {
        const b = lk.booking.get(x.bookingId)!;
        const p = lk.pkg.get(b.packageId)!;
        const ret = packageReturnDate(p, b.departureDate);
        const requiredUntil = (() => { const d = new Date(ret); d.setMonth(d.getMonth() + state.settings.passportMinValidityMonths); return d.toISOString().slice(0, 10); })();
        return { x, b, ret, requiredUntil, ok: passportValidForTrip(x, ret, state.settings.passportMinValidityMonths) };
      })
      .filter((r) => !r.ok || (r.x.passportExpiry && r.x.passportExpiry < addDays(today, 365)))
      .sort((a, b) => a.x.passportExpiry.localeCompare(b.x.passportExpiry));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, lk, today]);

  const docColumns: Column<DocumentRecord>[] = [
    { key: "traveler", header: t("documents.traveler"), sortValue: (d) => nm(lk.traveler.get(d.travelerId ?? "")), cell: (d) => <PersonCell name={nm(lk.traveler.get(d.travelerId ?? "")) || "—"} sub={nm(lk.customer.get(d.customerId))} /> },
    { key: "type", header: t("documents.type"), sortValue: (d) => d.type, cell: (d) => <span className="text-[13px]">{td(`enums.docType.${d.type}`)}</span> },
    { key: "booking", header: t("documents.booking"), sortValue: (d) => lk.booking.get(d.bookingId ?? "")?.ref ?? "", cell: (d) => <span className="font-mono text-xs" dir="ltr">{lk.booking.get(d.bookingId ?? "")?.ref ?? "—"}</span> },
    { key: "uploaded", header: t("documents.uploaded"), sortValue: (d) => d.uploadedAt, cell: (d) => <div className="text-[13px]">{fmt.date(d.uploadedAt)}<p className="text-xs text-muted">{actor(d.uploadedBy)}</p></div> },
    { key: "reviewer", header: t("documents.reviewer"), sortValue: (d) => d.reviewerId ?? "", cell: (d) => <span className="text-[13px]">{d.reviewerId ? actor(d.reviewerId) : "—"}</span> },
    { key: "status", header: t("common.status"), sortValue: (d) => d.status, cell: (d) => <div><DocStatusBadge status={d.status} />{d.rejectionReason && <p className="mt-1 max-w-[220px] truncate text-xs text-bad" title={d.rejectionReason}>{d.rejectionReason}</p>}</div> },
    { key: "open", header: "", cell: () => <Button variant="ghost" size="sm">{can("documents.review") ? t("documents.approve") + " / " + t("documents.reject") : t("common.preview")}</Button> },
  ];

  type M = (typeof missing)[number];
  const missingColumns: Column<M>[] = [
    { key: "traveler", header: t("documents.traveler"), sortValue: (r) => nm(lk.traveler.get(r.travelerId)), cell: (r) => <PersonCell name={nm(lk.traveler.get(r.travelerId))} sub={nm(lk.customer.get(lk.traveler.get(r.travelerId)?.customerId ?? ""))} /> },
    { key: "type", header: t("documents.type"), sortValue: (r) => r.type, cell: (r) => <span className="text-[13px]">{td(`enums.docType.${r.type}`)}</span> },
    { key: "booking", header: t("documents.booking"), sortValue: (r) => lk.booking.get(r.bookingId)?.ref ?? "", cell: (r) => <Link href={`/admin/bookings/${r.bookingId}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-blue-brand hover:underline" dir="ltr">{lk.booking.get(r.bookingId)?.ref}</Link> },
    { key: "dep", header: t("bookings.departure"), sortValue: (r) => lk.booking.get(r.bookingId)?.departureDate ?? "", cell: (r) => { const d = lk.booking.get(r.bookingId)!.departureDate; return <span className="text-[13px]">{fmt.date(d)} <span className="text-xs text-muted">({t("overview.inDays", { n: fmt.number(daysBetween(today, d)) })})</span></span>; } },
    { key: "status", header: t("common.status"), cell: (r) => <DocStatusBadge status={r.status} /> },
    { key: "act", header: "", cell: (r) => <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setUpload({ travelerId: r.travelerId, type: r.type }); }}><FileUp /> {t("common.upload")}</Button> },
  ];

  type E = (typeof expiring)[number];
  const expiryColumns: Column<E>[] = [
    { key: "traveler", header: t("documents.traveler"), sortValue: (r) => nm(r.x), cell: (r) => <PersonCell name={nm(r.x)} sub={<span className="font-mono" dir="ltr">{r.x.passportNo}</span>} /> },
    { key: "booking", header: t("documents.booking"), cell: (r) => <Link href={`/admin/bookings/${r.b.id}`} className="font-mono text-xs text-blue-brand hover:underline" dir="ltr">{r.b.ref}</Link> },
    { key: "expiry", header: t("travelers.expiry"), sortValue: (r) => r.x.passportExpiry, cell: (r) => <span className={r.ok ? "text-[13px]" : "text-[13px] font-semibold text-bad"}>{fmt.date(r.x.passportExpiry)}</span> },
    { key: "until", header: t("listing.return"), cell: (r) => <span className="text-[13px] text-ink-soft">{fmt.date(r.ret)}</span> },
    { key: "status", header: t("common.status"), cell: (r) => r.ok ? <Badge tone="warn">{t("documents.expiresOn", { date: fmt.date(r.x.passportExpiry) })}</Badge> : <Badge tone="bad">{t("travelers.passportWarning", { months: state.settings.passportMinValidityMonths })}</Badge> },
  ];

  return (
    <>
      <PageHeader
        title={t("documents.title")}
        description={t("documents.sub")}
        actions={<Button onClick={() => setUpload({})}><FileUp /> {t("documents.upload")}</Button>}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("documents.queue")} value={fmt.number(queue.length)} icon={FileClock} accent="orange" />
        <KpiCard label={t("documents.missingList")} value={fmt.number(missing.length)} icon={FileX2} accent="red" />
        <KpiCard label={t("enums.docStatus.approved")} value={fmt.number(state.documents.filter((d) => d.status === "approved").length)} icon={FileCheck2} accent="green" />
        <KpiCard label={t("documents.expiryAlerts")} value={fmt.number(expiring.length)} icon={IdCard} accent="navy" />
      </div>
      <Tabs
        value={tab}
        onValueChange={setTab}
        tabs={[
          { value: "queue", label: t("documents.queue"), count: queue.length, icon: FileClock },
          { value: "missing", label: t("documents.missingList"), count: missing.length, icon: FileX2 },
          { value: "all", label: t("documents.all"), count: state.documents.length, icon: Files },
          { value: "expiry", label: t("documents.expiryAlerts"), count: expiring.length, icon: IdCard },
        ]}
      >
        <TabPanel value="queue">
          <DataTable rows={queue} columns={docColumns} getRowId={(d) => d.id} onRowClick={(d) => setPreview(d.id)} searchText={(d) => `${nm(lk.traveler.get(d.travelerId ?? ""))} ${d.fileName} ${lk.booking.get(d.bookingId ?? "")?.ref}`} initialSort={{ key: "uploaded", dir: "desc" }} />
        </TabPanel>
        <TabPanel value="missing">
          <DataTable rows={missing} columns={missingColumns} getRowId={(r) => r.key} searchText={(r) => `${nm(lk.traveler.get(r.travelerId))} ${lk.booking.get(r.bookingId)?.ref}`} initialSort={{ key: "dep", dir: "asc" }} />
        </TabPanel>
        <TabPanel value="all">
          <DataTable
            rows={all}
            columns={docColumns}
            getRowId={(d) => d.id}
            onRowClick={(d) => setPreview(d.id)}
            searchText={(d) => `${lk.traveler.get(d.travelerId ?? "")?.nameEn} ${lk.traveler.get(d.travelerId ?? "")?.nameAr} ${d.fileName} ${lk.booking.get(d.bookingId ?? "")?.ref}`}
            initialSort={{ key: "uploaded", dir: "desc" }}
            toolbar={
              <>
                <Select value={type} onChange={(e) => setType(e.target.value as DocType | "")} className="w-48">
                  <option value="">{t("common.all")}</option>
                  {TYPES.map((x) => <option key={x} value={x}>{td(`enums.docType.${x}`)}</option>)}
                </Select>
                <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
                  <option value="">{t("travelers.allDocStatus")}</option>
                  {(["uploaded", "under_review", "approved", "rejected"] as const).map((x) => <option key={x} value={x}>{td(`enums.docStatus.${x}`)}</option>)}
                </Select>
              </>
            }
          />
        </TabPanel>
        <TabPanel value="expiry">
          <p className="mb-3 text-[13px] text-muted">{t("documents.expiryAlertsSub")}</p>
          <DataTable rows={expiring} columns={expiryColumns} getRowId={(r) => r.x.id} searchText={(r) => `${r.x.nameEn} ${r.x.nameAr} ${r.x.passportNo}`} initialSort={{ key: "expiry", dir: "asc" }} />
        </TabPanel>
      </Tabs>
      <DocumentPreviewDialog docId={preview} onOpenChange={(v) => !v && setPreview(null)} />
      <UploadDocumentDialog open={!!upload} onOpenChange={(v) => !v && setUpload(null)} travelerId={upload?.travelerId} type={upload?.type} />
    </>
  );
}
