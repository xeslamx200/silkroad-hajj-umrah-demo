"use client";
import * as React from "react";
import { Check, FileUp, Printer, XCircle, Info, Eye } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { bookingDocSummary, bookingMoney, packageReturnDate, travelerDocStatuses } from "@/lib/business";
import { cn } from "@/lib/utils";
import { Dialog } from "../ui/dialog";
import { Button } from "../ui/button";
import { Logo } from "../brand/logo";
import { DocStatusBadge, BookingStatusBadge } from "../status";
import { UploadDocumentDialog, DocumentPreviewDialog } from "../admin/dialogs/document-dialogs";
import type { Booking, DocType } from "@/lib/types";

export function BookingProgress({ booking }: { booking: Booking }) {
  const { t, fmt } = useI18n();
  const state = useData();
  const docs = bookingDocSummary(state, booking.id);
  const money = bookingMoney(state, booking);
  const confirmed = booking.status === "confirmed" || booking.status === "completed";
  if (booking.status === "cancelled") {
    return <p className="flex items-center gap-2 rounded-lg bg-bad-bg px-4 py-3 text-sm font-medium text-bad"><XCircle className="size-4" />{t("portal.next.cancelled")}</p>;
  }
  const stages = [
    { key: "request", done: true },
    { key: "review", done: booking.status !== "new" },
    { key: "documents", done: docs.complete || confirmed },
    { key: "payment", done: money.depositMet || confirmed },
    { key: "confirmed", done: confirmed },
  ] as const;
  const current = stages.findIndex((s) => !s.done);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {stages.map((s, i) => (
        <li key={s.key} className="flex flex-col items-center text-center">
          <div className="flex w-full items-center">
            <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : stages[i - 1].done && s.done ? "bg-ok" : "bg-line-strong")} />
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold", s.done ? "border-ok bg-ok text-white" : i === current ? "border-navy-900 bg-white text-navy-900 ring-4 ring-navy-100" : "border-line-strong bg-white text-muted")}>
              {s.done ? <Check className="size-4" strokeWidth={3} /> : fmt.number(i + 1)}
            </span>
            <span className={cn("h-0.5 flex-1", i === stages.length - 1 ? "bg-transparent" : s.done && stages[i + 1].done ? "bg-ok" : "bg-line-strong")} />
          </div>
          <span className={cn("mt-2 text-[11px] leading-tight sm:text-xs", i === current ? "font-semibold text-ink" : "text-muted")}>{t(`portal.stages.${s.key}`)}</span>
        </li>
      ))}
    </ol>
  );
}

export function ConfirmationDialog({ bookingId, open, onOpenChange }: { bookingId: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const b = state.bookings.find((x) => x.id === bookingId);
  if (!b) return null;
  const pkg = state.packages.find((p) => p.id === b.packageId)!;
  const c = state.customers.find((x) => x.id === b.customerId);
  const travelers = state.travelers.filter((x) => x.bookingId === b.id);
  const money = bookingMoney(state, b);
  const mk = state.hotels.find((h) => h.id === pkg.makkahHotelId);
  const md = state.hotels.find((h) => h.id === pkg.madinahHotelId);
  const final = b.status === "confirmed" || b.status === "completed";
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={final ? t("portal.confirmationTitle") : t("portal.requestSummary")} footer={<Button onClick={() => window.print()}><Printer /> {t("common.print")} / PDF</Button>}>
      {!final && <p className="no-print mb-4 flex items-start gap-2 rounded-md bg-info-bg p-3 text-xs text-info"><Info className="mt-0.5 size-4 shrink-0" />{t("portal.confirmationOnlyConfirmed")}</p>}
      <div className="print-area rounded-lg border border-line p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
          <Logo variant="light" height={76} />
          <div className="text-end">
            <p className="text-lg font-bold text-navy-900">{final ? t("portal.confirmationTitle") : t("portal.requestSummary")}</p>
            <p className="font-mono text-sm" dir="ltr">{b.ref}</p>
            <div className="mt-1"><BookingStatusBadge status={b.status} /></div>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-xs text-muted">{t("bookings.customer")}</dt><dd className="font-semibold">{nm(c)}</dd></div>
          <div><dt className="text-xs text-muted">{t("bookings.bookingDate")}</dt><dd>{fmt.date(b.createdAt)}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-muted">{t("bookings.package")}</dt><dd className="font-semibold">{tx(pkg.name)}</dd></div>
          <div><dt className="text-xs text-muted">{t("listing.departure")}</dt><dd>{fmt.dateLong(b.departureDate)}</dd></div>
          <div><dt className="text-xs text-muted">{t("listing.return")}</dt><dd>{fmt.dateLong(packageReturnDate(pkg, b.departureDate))}</dd></div>
          <div><dt className="text-xs text-muted">{t("details.makkahHotel")}</dt><dd>{tx(mk?.name)} · {t("common.nights", { n: pkg.makkahNights })}</dd></div>
          <div><dt className="text-xs text-muted">{t("details.madinahHotel")}</dt><dd>{tx(md?.name)} · {t("common.nights", { n: pkg.madinahNights })}</dd></div>
          <div><dt className="text-xs text-muted">{t("bookings.roomType")}</dt><dd>{td(`enums.roomType.${b.roomType}`)}</dd></div>
          <div><dt className="text-xs text-muted">{t("details.airline")}</dt><dd>{pkg.airline}</dd></div>
        </dl>
        <table className="mt-5 w-full text-sm">
          <thead><tr className="border-b border-line text-xs text-muted"><th className="py-2 text-start font-medium">#</th><th className="py-2 text-start font-medium">{t("travelers.name")}</th><th className="py-2 text-start font-medium">{t("travelers.passport")}</th></tr></thead>
          <tbody>{travelers.map((x, i) => <tr key={x.id} className="border-b border-line/60"><td className="py-2 tabular">{fmt.number(i + 1)}</td><td className="py-2">{x.nameEn}<span className="ms-2 text-muted">{x.nameAr}</span></td><td className="py-2 font-mono text-xs" dir="ltr">{x.passportNo}</td></tr>)}</tbody>
        </table>
        <div className="mt-5 ms-auto w-full max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-muted">{t("bookings.total")}</span><span className="tabular">{fmt.money(money.gross)}</span></div>
          <div className="flex justify-between"><span className="text-muted">{t("bookings.paid")}</span><span className="tabular text-ok">{fmt.money(money.paid)}</span></div>
          <div className="flex justify-between border-t border-line pt-1.5 font-bold"><span>{t("bookings.remaining")}</span><span className="tabular">{fmt.money(money.remaining)}</span></div>
        </div>
        <p className="mt-6 border-t border-line pt-4 text-center text-[11px] leading-relaxed text-muted">{t("booking.disclaimer")}</p>
      </div>
    </Dialog>
  );
}

/** Required-document checklist for every traveler on a booking, with customer upload */
export function TravelerDocuments({ bookingId }: { bookingId: string }) {
  const { t, td, nm } = useI18n();
  const state = useData();
  const b = state.bookings.find((x) => x.id === bookingId)!;
  const travelers = state.travelers.filter((x) => x.bookingId === bookingId);
  const [upload, setUpload] = React.useState<{ travelerId: string; type: DocType } | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const locked = b.status === "cancelled" || b.status === "completed";
  const extras = state.documents.filter((d) => d.bookingId === bookingId && !["passport", "photo", "national_id"].includes(d.type));
  return (
    <div className="space-y-3">
      {travelers.map((x) => (
        <div key={x.id} className="rounded-lg border border-line bg-white">
          <p className="border-b border-line px-4 py-2.5 text-sm font-semibold">{nm(x)} <span className="font-normal text-muted">· {td(`enums.relation.${x.relation}`)}</span></p>
          <ul className="divide-y divide-line">
            {travelerDocStatuses(state.documents, x).map((d) => (
              <li key={d.type} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">{td(`enums.docType.${d.type}`)}</p>
                  {d.status === "rejected" && d.doc?.rejectionReason && <p className="text-xs text-bad">{t("portal.rejectedBecause", { reason: d.doc.rejectionReason })}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <DocStatusBadge status={d.status} />
                  {d.doc && <Button size="icon-sm" variant="ghost" onClick={() => setPreview(d.doc!.id)} aria-label={t("common.preview")}><Eye /></Button>}
                  {!locked && (d.status === "missing" || d.status === "rejected") && (
                    <Button size="sm" variant={d.status === "rejected" ? "danger-outline" : "primary"} onClick={() => setUpload({ travelerId: x.id, type: d.type })}>
                      <FileUp /> {d.status === "rejected" ? t("portal.reupload") : t("common.upload")}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {extras.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {extras.map((d) => (
            <button key={d.id} type="button" onClick={() => setPreview(d.id)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs hover:bg-subtle">
              <FileUp className="size-3.5" />{td(`enums.docType.${d.type}`)} — {nm(state.travelers.find((x) => x.id === d.travelerId))}
            </button>
          ))}
        </div>
      )}
      <UploadDocumentDialog open={!!upload} onOpenChange={(v) => !v && setUpload(null)} travelerId={upload?.travelerId} type={upload?.type} />
      <DocumentPreviewDialog docId={preview} onOpenChange={(v) => !v && setPreview(null)} readOnly />
    </div>
  );
}
