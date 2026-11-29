"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Download, Route, ShieldCheck, AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { packageReturnDate, passportValidForTrip, travelerDocOverall, travelerRooms } from "@/lib/business";
import { downloadCsv } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Tooltip } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, PersonCell, RequirePerm, useLookups } from "@/components/admin/common";
import { DocStatusBadge, TravelStatusBadge } from "@/components/status";
import { AssignTripDialog } from "@/components/admin/dialogs/assign-trip-dialog";
import type { DocStatus, TravelStatus } from "@/lib/types";

export default function TravelersPage() {
  return (
    <RequirePerm perm="travelers.view">
      <React.Suspense fallback={null}>
        <Travelers />
      </React.Suspense>
    </RequirePerm>
  );
}

function Travelers() {
  const { t, td, tx, nm, fmt } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const state = useData();
  const verifyTraveler = useData((s) => s.verifyTraveler);
  const { can } = usePermissions();
  const lk = useLookups();
  const [trip, setTrip] = React.useState(params.get("trip") ?? "");
  const [doc, setDoc] = React.useState<DocStatus | "">("");
  const [travel, setTravel] = React.useState<TravelStatus | "">("");
  const [verified, setVerified] = React.useState("");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const manage = can("travelers.manage");

  const rows = React.useMemo(() => {
    return state.travelers
      .map((x) => {
        const b = lk.booking.get(x.bookingId)!;
        const p = lk.pkg.get(b?.packageId ?? "");
        const ret = p ? packageReturnDate(p, b.departureDate) : b?.departureDate ?? "";
        return { x, b, p, docStatus: travelerDocOverall(state.documents, x), passOk: passportValidForTrip(x, ret, state.settings.passportMinValidityMonths), rooms: travelerRooms(state.rooms, x.id) };
      })
      .filter((r) => r.b)
      .filter((r) => !trip || (trip === "none" ? !r.x.tripId : r.x.tripId === trip))
      .filter((r) => !doc || r.docStatus === doc)
      .filter((r) => !travel || r.x.travelStatus === travel)
      .filter((r) => !verified || (verified === "yes" ? r.x.verified : !r.x.verified));
  }, [state, lk, trip, doc, travel, verified]);
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    { key: "name", header: t("travelers.name"), sortValue: (r) => nm(r.x), cell: (r) => (
      <div className="flex items-center gap-2">
        <PersonCell name={nm(r.x)} sub={`${td(`enums.gender.${r.x.gender}`)} · ${td(`enums.relation.${r.x.relation}`)}`} />
        {r.x.verified && <Tooltip content={t("travelers.verified")}><ShieldCheck className="size-4 shrink-0 text-ok" /></Tooltip>}
      </div>
    ) },
    { key: "booking", header: t("travelers.booking"), sortValue: (r) => r.b.ref, cell: (r) => <div><span className="font-mono text-xs font-semibold text-blue-brand" dir="ltr">{r.b.ref}</span><p className="max-w-[160px] truncate text-xs text-muted">{nm(lk.customer.get(r.x.customerId))}</p></div> },
    { key: "passport", header: t("travelers.passport"), sortValue: (r) => r.x.passportExpiry, cell: (r) => (
      <div>
        <span className="font-mono text-xs" dir="ltr">{r.x.passportNo || "—"}</span>
        <p className={r.passOk ? "text-xs text-muted" : "flex items-center gap-1 text-xs font-medium text-bad"}>{!r.passOk && <AlertTriangle className="size-3" />}{r.x.passportExpiry ? fmt.date(r.x.passportExpiry) : "—"}</p>
      </div>
    ) },
    { key: "package", header: t("bookings.package"), sortValue: (r) => r.b.departureDate, cell: (r) => <div className="text-[13px]"><p className="max-w-[180px] truncate">{tx(r.p?.name)}</p><p className="text-xs text-muted">{fmt.date(r.b.departureDate)}</p></div> },
    { key: "trip", header: t("travelers.group"), sortValue: (r) => r.x.tripId ?? "", cell: (r) => r.x.tripId ? <span className="font-mono text-xs">{lk.trip.get(r.x.tripId)?.code}</span> : <span className="text-xs text-muted">{t("travelers.noTrip")}</span> },
    { key: "room", header: t("travelers.room"), cell: (r) => <span className="text-xs text-ink-soft">{r.rooms.length ? r.rooms.map((rm) => `#${rm.roomNo}`).join(" · ") : "—"}</span> },
    { key: "docs", header: t("travelers.docs"), sortValue: (r) => r.docStatus, cell: (r) => <DocStatusBadge status={r.docStatus} /> },
    { key: "status", header: t("travelers.travelStatus"), sortValue: (r) => r.x.travelStatus, cell: (r) => <TravelStatusBadge status={r.x.travelStatus} /> },
    ...(manage ? [{
      key: "verify", header: "", cell: (r: Row) => (
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); verifyTraveler(r.x.id, !r.x.verified); toast.success(r.x.verified ? t("common.success") : t("travelers.verifiedToast")); }}>
          {r.x.verified ? t("travelers.unverify") : t("travelers.verify")}
        </Button>
      ),
    }] : []),
  ];

  const exportManifest = () => {
    const list = selected.length ? rows.filter((r) => selected.includes(r.x.id)) : rows;
    downloadCsv(`silkroad-manifest-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["#", t("common.nameEn"), t("common.nameAr"), t("booking.gender"), t("booking.dob"), t("booking.nationality"), t("booking.passportNo"), t("booking.passportExpiry"), t("booking.nationalId"), t("travelers.relation"), t("travelers.booking"), t("travelers.group"), t("travelers.room"), t("travelers.special")],
      ...list.map((r, i) => [i + 1, r.x.nameEn, r.x.nameAr, r.x.gender, r.x.dob, r.x.nationality, r.x.passportNo, r.x.passportExpiry, r.x.nationalId, r.x.relation, r.b.ref, lk.trip.get(r.x.tripId ?? "")?.code ?? "", r.rooms.map((rm) => rm.roomNo).join("/"), r.x.specialNeeds]),
    ]);
  };

  return (
    <>
      <PageHeader
        title={t("travelers.title")}
        description={t("travelers.sub")}
        actions={
          <>
            <Button variant="outline" onClick={exportManifest}><Download /> {t("travelers.exportManifest")}</Button>
            {can("trips.manage") && (
              <Button disabled={selected.length === 0} onClick={() => setAssignOpen(true)}><Route /> {t("travelers.assignSelected", { n: fmt.number(selected.length) })}</Button>
            )}
          </>
        }
      />
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(r: Row) => r.x.id}
        onRowClick={(r: Row) => router.push(`/admin/bookings/${r.x.bookingId}`)}
        selectable={can("trips.manage")}
        selected={selected}
        onSelectedChange={setSelected}
        initialQuery={params.get("q") ?? ""}
        searchText={(r: Row) => `${r.x.nameEn} ${r.x.nameAr} ${r.x.passportNo} ${r.x.nationalId} ${r.b.ref}`}
        initialSort={{ key: "package", dir: "asc" }}
        toolbar={
          <>
            <Select value={trip} onChange={(e) => setTrip(e.target.value)} className="w-48">
              <option value="">{t("travelers.allTrips")}</option>
              <option value="none">{t("travelers.noTrip")}</option>
              {state.trips.map((x) => <option key={x.id} value={x.id}>{x.code}</option>)}
            </Select>
            <Select value={doc} onChange={(e) => setDoc(e.target.value as DocStatus | "")} className="w-44">
              <option value="">{t("travelers.allDocStatus")}</option>
              {(["missing", "under_review", "rejected", "approved"] as const).map((x) => <option key={x} value={x}>{td(`enums.docStatus.${x}`)}</option>)}
            </Select>
            <Select value={travel} onChange={(e) => setTravel(e.target.value as TravelStatus | "")} className="w-40">
              <option value="">{t("travelers.allTravelStatus")}</option>
              {(["registered", "ready", "traveling", "returned", "cancelled"] as const).map((x) => <option key={x} value={x}>{td(`enums.travelStatus.${x}`)}</option>)}
            </Select>
            <Select value={verified} onChange={(e) => setVerified(e.target.value)} className="w-36">
              <option value="">{t("common.all")}</option>
              <option value="yes">{t("travelers.verified")}</option>
              <option value="no">{t("travelers.notVerified")}</option>
            </Select>
          </>
        }
      />
      <AssignTripDialog open={assignOpen} onOpenChange={setAssignOpen} travelerIds={selected} onDone={() => setSelected([])} />
    </>
  );
}
