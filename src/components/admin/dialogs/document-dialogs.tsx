"use client";
import * as React from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, FileText, Search, UploadCloud, XCircle, Trash2, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { fileToStoredDataUrl, cn } from "@/lib/utils";
import { Dialog, ConfirmDialog } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Field, Select, Textarea } from "../../ui/form";
import { DL } from "../../ui/misc";
import { DocStatusBadge } from "../../status";
import { useActorName, useLookups } from "../common";
import type { DocType, DocumentRecord, Traveler } from "@/lib/types";

const DOC_TYPES: DocType[] = ["passport", "national_id", "photo", "visa", "ticket", "booking_confirmation", "receipt", "other"];

type UploadProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  customerId?: string;
  bookingId?: string;
  travelerId?: string;
  type?: DocType;
  onUploaded?: () => void;
};

export function UploadDocumentDialog(props: UploadProps) {
  return props.open ? <UploadBody {...props} /> : null;
}

function UploadBody({ open, onOpenChange, customerId, bookingId, travelerId, type: fixedType, onUploaded }: UploadProps) {
  const { t, td, nm } = useI18n();
  const travelers = useData((s) => s.travelers);
  const uploadDocument = useData((s) => s.uploadDocument);
  const candidates: Traveler[] = travelers.filter((x) =>
    travelerId ? x.id === travelerId : bookingId ? x.bookingId === bookingId : customerId ? x.customerId === customerId : true
  );
  const [tid, setTid] = React.useState(() => travelerId ?? (candidates.length === 1 ? candidates[0].id : ""));
  const [type, setType] = React.useState<DocType>(fixedType ?? "passport");
  const [file, setFile] = React.useState<File | null>(null);
  const [drag, setDrag] = React.useState(false);
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) { setErr(t("documents.tooLarge")); return; }
    setErr("");
    setFile(f);
  };

  const submit = async () => {
    const tr = travelers.find((x) => x.id === tid);
    if (!tr) { setErr(t("documents.selectTraveler")); return; }
    if (!file) { setErr(t("documents.chooseFile")); return; }
    setBusy(true);
    try {
      const dataUrl = await fileToStoredDataUrl(file);
      uploadDocument({
        customerId: tr.customerId, travelerId: tr.id, bookingId: tr.bookingId, type, fileName: file.name, fileSize: file.size,
        mime: file.type || "application/octet-stream", dataUrl,
        expiryDate: type === "passport" ? tr.passportExpiry : undefined,
      });
      toast.success(t("documents.uploadedToast"));
      onUploaded?.();
      onOpenChange(false);
    } catch {
      toast.error(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("documents.upload")}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button onClick={submit} loading={busy}><UploadCloud /> {t("common.upload")}</Button>
        </>
      }
    >
      <div className="grid gap-4">
        {!travelerId && (
          <Field label={t("documents.traveler")} required>
            <Select value={tid} onChange={(e) => setTid(e.target.value)}>
              <option value="">{t("documents.selectTraveler")}</option>
              {candidates.map((x) => <option key={x.id} value={x.id}>{nm(x)} — {x.passportNo}</option>)}
            </Select>
          </Field>
        )}
        {!fixedType && (
          <Field label={t("documents.type")} required>
            <Select value={type} onChange={(e) => setType(e.target.value as DocType)}>
              {DOC_TYPES.map((d) => <option key={d} value={d}>{td(`enums.docType.${d}`)}</option>)}
            </Select>
          </Field>
        )}
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          className={cn("flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors", drag ? "border-blue-brand bg-info-bg" : "border-line-strong hover:border-blue-brand/60 hover:bg-canvas")}
        >
          <UploadCloud className="size-8 text-blue-brand" />
          <p className="mt-2 text-sm font-medium">{file ? file.name : t("documents.chooseFile")}</p>
          <p className="mt-1 text-xs text-muted">{file ? `${(file.size / 1024).toFixed(0)} KB` : t("documents.fileHint")}</p>
          <input ref={inputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <p className="text-xs text-muted">{t("documents.largeFileNote")}</p>
        {err && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad" role="alert">{err}</p>}
      </div>
    </Dialog>
  );
}

/** Mock rendering of seeded (file-less) documents — clearly marked as a specimen */
function Specimen({ doc, traveler }: { doc: DocumentRecord; traveler?: Traveler }) {
  const { t, td, fmt } = useI18n();
  const isPhoto = doc.type === "photo";
  return (
    <div className="relative mx-auto aspect-[1.42] w-full max-w-md overflow-hidden rounded-xl border border-line bg-gradient-to-br from-[#eef3fb] via-white to-[#e7f6f7] p-5 shadow-card" dir="ltr">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="-rotate-12 text-4xl font-black tracking-widest text-bad/15">SPECIMEN</span>
      </div>
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-navy-800">
        <span>{td(`enums.docType.${doc.type}`)}</span>
        <span className="text-muted">DEMO</span>
      </div>
      <div className="mt-4 flex gap-4">
        <div className={cn("flex shrink-0 items-center justify-center rounded-md bg-navy-100 text-navy-700", isPhoto ? "h-28 w-24" : "h-24 w-20")}>
          <UserRound className="size-10" />
        </div>
        {!isPhoto && traveler && (
          <dl className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <div className="col-span-2"><dt className="text-muted">Name</dt><dd className="font-semibold">{traveler.nameEn}</dd></div>
            <div><dt className="text-muted">No.</dt><dd className="font-mono font-semibold">{doc.type === "national_id" ? traveler.nationalId : traveler.passportNo}</dd></div>
            <div><dt className="text-muted">Nationality</dt><dd className="font-semibold">{traveler.nationality}</dd></div>
            <div><dt className="text-muted">Birth</dt><dd className="font-semibold">{fmt.date(traveler.dob)}</dd></div>
            <div><dt className="text-muted">Expiry</dt><dd className="font-semibold">{traveler.passportExpiry ? fmt.date(traveler.passportExpiry) : "—"}</dd></div>
          </dl>
        )}
      </div>
      {doc.type === "passport" && traveler && (
        <p className="absolute inset-x-5 bottom-4 truncate font-mono text-[10px] tracking-widest text-ink-soft">
          P&lt;EGY{traveler.nameEn.toUpperCase().replace(/\s+/g, "<")}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
        </p>
      )}
      <p className="absolute bottom-1 end-3 text-[9px] text-muted">{t("documents.specimen")}</p>
    </div>
  );
}

type PreviewProps = { docId: string | null; onOpenChange: (v: boolean) => void; readOnly?: boolean };

export function DocumentPreviewDialog(props: PreviewProps) {
  return props.docId ? <PreviewBody key={props.docId} {...props} /> : null;
}

function PreviewBody({ docId, onOpenChange, readOnly }: PreviewProps) {
  const { t, td, nm, fmt } = useI18n();
  const doc = useData((s) => s.documents.find((d) => d.id === docId));
  const reviewDocument = useData((s) => s.reviewDocument);
  const deleteDocument = useData((s) => s.deleteDocument);
  const lk = useLookups();
  const actor = useActorName();
  const { can } = usePermissions();
  const [mode, setMode] = React.useState<"view" | "reject">("view");
  const [reason, setReason] = React.useState("");
  const [notes, setNotes] = React.useState(() => doc?.notes ?? "");
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [err, setErr] = React.useState("");

  if (!doc) return null;
  const traveler = doc.travelerId ? lk.traveler.get(doc.travelerId) : undefined;
  const booking = doc.bookingId ? lk.booking.get(doc.bookingId) : undefined;
  const canReview = !readOnly && can("documents.review");

  const download = () => {
    const a = document.createElement("a");
    if (doc.dataUrl) {
      a.href = doc.dataUrl;
      a.download = doc.fileName;
    } else {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#f1f4fa"/><text x="50%" y="45%" font-family="Arial" font-size="28" text-anchor="middle" fill="#04113d">SILK ROAD — DEMO SPECIMEN</text><text x="50%" y="58%" font-family="Arial" font-size="16" text-anchor="middle" fill="#6b7390">${doc.fileName} · ${traveler?.nameEn ?? ""}</text></svg>`;
      a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      a.download = doc.fileName.replace(/\.\w+$/, "") + "-specimen.svg";
    }
    a.click();
  };

  return (
    <>
      <Dialog
        open={!!docId}
        onOpenChange={onOpenChange}
        size="xl"
        title={t("documents.previewTitle")}
        description={`${td(`enums.docType.${doc.type}`)} · ${traveler ? nm(traveler) : ""}`}
        footer={
          <>
            {canReview && (
              <Button variant="ghost" className="me-auto text-bad" onClick={() => setConfirmDelete(true)}><Trash2 /> {t("common.delete")}</Button>
            )}
            <Button variant="outline" onClick={download}><Download /> {doc.dataUrl ? t("common.download") : t("documents.downloadDemo")}</Button>
            {canReview && mode === "view" && doc.status === "uploaded" && (
              <Button variant="subtle" onClick={() => { reviewDocument(doc.id, "under_review"); toast.success(t("common.success")); }}><Search /> {t("documents.startReview")}</Button>
            )}
            {canReview && mode === "view" && doc.status !== "rejected" && (
              <Button variant="danger-outline" onClick={() => setMode("reject")}><XCircle /> {t("documents.reject")}</Button>
            )}
            {canReview && mode === "view" && doc.status !== "approved" && (
              <Button variant="success" onClick={() => { reviewDocument(doc.id, "approved", undefined, notes); toast.success(t("documents.approved")); onOpenChange(false); }}>
                <CheckCircle2 /> {t("documents.approve")}
              </Button>
            )}
            {mode === "reject" && (
              <>
                <Button variant="outline" onClick={() => setMode("view")}>{t("common.back")}</Button>
                <Button variant="danger" onClick={() => {
                  if (reason.trim().length < 5) { setErr(t("validation.minChars", { n: 5 })); return; }
                  reviewDocument(doc.id, "rejected", reason.trim(), notes);
                  toast.success(t("documents.rejected"));
                  onOpenChange(false);
                }}><XCircle /> {t("documents.reject")}</Button>
              </>
            )}
          </>
        }
      >
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="flex min-h-[280px] items-center justify-center rounded-lg bg-canvas p-4">
            {doc.dataUrl?.startsWith("data:image") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={doc.dataUrl} alt={doc.fileName} className="max-h-[420px] rounded-md object-contain shadow-card" />
            ) : doc.dataUrl?.startsWith("data:application/pdf") ? (
              <object data={doc.dataUrl} type="application/pdf" className="h-[420px] w-full rounded-md" aria-label={doc.fileName}>
                <p className="text-sm text-muted">{t("documents.noPreview")}</p>
              </object>
            ) : ["passport", "national_id", "photo"].includes(doc.type) ? (
              <Specimen doc={doc} traveler={traveler} />
            ) : (
              <div className="text-center text-muted">
                <FileText className="mx-auto size-12" />
                <p className="mt-2 text-sm">{doc.fileName}</p>
                <p className="mt-1 text-xs">{t("documents.noPreview")}</p>
              </div>
            )}
          </div>
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="truncate font-mono text-xs text-muted" dir="ltr">{doc.fileName}</span>
              <DocStatusBadge status={doc.status} />
            </div>
            <DL
              cols={2}
              items={[
                { label: t("documents.customer"), value: nm(lk.customer.get(doc.customerId)) },
                { label: t("documents.booking"), value: booking?.ref },
                { label: t("documents.uploaded"), value: fmt.dateTime(doc.uploadedAt) },
                { label: t("documents.uploadedBy"), value: actor(doc.uploadedBy) },
                { label: t("documents.reviewer"), value: doc.reviewerId ? actor(doc.reviewerId) : undefined },
                { label: t("common.updatedAt"), value: doc.reviewedAt ? fmt.dateTime(doc.reviewedAt) : undefined },
                ...(doc.expiryDate ? [{ label: t("travelers.expiry"), value: fmt.date(doc.expiryDate) }] : []),
                { label: t("common.type"), value: `${(doc.fileSize / 1024).toFixed(0)} KB · ${doc.mime.split("/")[1]}` },
              ]}
            />
            {doc.rejectionReason && (
              <div className="rounded-md bg-bad-bg p-3 text-sm text-bad">
                <p className="text-xs font-semibold">{t("documents.reason")}</p>
                <p className="mt-0.5">{doc.rejectionReason}</p>
              </div>
            )}
            {canReview ? (
              <Field label={t("documents.verificationNotes")}>
                <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            ) : doc.notes ? (
              <p className="rounded-md bg-canvas p-3 text-sm">{doc.notes}</p>
            ) : null}
            {mode === "reject" && (
              <Field label={t("documents.reason")} error={err} required>
                <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("documents.reasonPh")} autoFocus aria-invalid={!!err} />
              </Field>
            )}
          </div>
        </div>
      </Dialog>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("common.confirmDelete")}
        description={t("common.irreversible")}
        confirmLabel={t("common.yesDelete")}
        onConfirm={() => { deleteDocument(doc.id); setConfirmDelete(false); onOpenChange(false); toast.success(t("documents.deleted")); }}
      />
    </>
  );
}
