"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Plus, Printer, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { bookingMoney } from "@/lib/business";
import { downloadCsv } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, PersonCell, RequirePerm, useLookups } from "@/components/admin/common";
import { BookingStatusBadge } from "@/components/status";
import type { BookingStatus } from "@/lib/types";

const STATUSES: BookingStatus[] = ["new", "under_review", "waiting_documents", "waiting_payment", "confirmed", "cancelled", "completed"];

export default function BookingsPage() {
  return (
    <RequirePerm perm="bookings.view">
      <React.Suspense fallback={null}>
        <BookingsList />
      </React.Suspense>
    </RequirePerm>
  );
}

function BookingsList() {
  const { t, td, tx, nm, fmt } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const state = useData();
  const { staff, can } = usePermissions();
  const lk = useLookups();
  const [status, setStatus] = React.useState(params.get("status") ?? "");
  const [pkg, setPkg] = React.useState(params.get("package") ?? "");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [assignee, setAssignee] = React.useState("");

  const scoped = staff?.role === "sales";
  const rows = React.useMemo(() => {
    return state.bookings
      .filter((b) => !scoped || !b.assignedTo || b.assignedTo === staff?.id)
      .filter((b) => !status || b.status === status)
      .filter((b) => !pkg || b.packageId === pkg)
      .filter((b) => !from || b.departureDate >= from)
      .filter((b) => !to || b.departureDate <= to)
      .filter((b) => !assignee || (assignee === "none" ? !b.assignedTo : b.assignedTo === assignee))
      .map((b) => ({ b, m: bookingMoney(state, b) }));
  }, [state, scoped, staff, status, pkg, from, to, assignee]);

  type Row = (typeof rows)[number];
  const columns: Column<Row>[] = [
    { key: "ref", header: t("bookings.ref"), sortValue: (r) => r.b.ref, cell: (r) => <span className="whitespace-nowrap font-mono text-[13px] font-semibold text-blue-brand" dir="ltr">{r.b.ref}</span> },
    { key: "customer", header: t("bookings.customer"), sortValue: (r) => nm(lk.customer.get(r.b.customerId)), cell: (r) => <PersonCell name={nm(lk.customer.get(r.b.customerId))} sub={<span dir="ltr">{lk.customer.get(r.b.customerId)?.phone}</span>} /> },
    { key: "package", header: t("bookings.package"), sortValue: (r) => tx(lk.pkg.get(r.b.packageId)?.name), cell: (r) => <span className="line-clamp-2 max-w-[200px] text-[13px]">{tx(lk.pkg.get(r.b.packageId)?.name)}</span> },
    { key: "created", header: t("bookings.bookingDate"), sortValue: (r) => r.b.createdAt, cell: (r) => <span className="whitespace-nowrap text-[13px] text-ink-soft">{fmt.date(r.b.createdAt)}</span> },
    { key: "dep", header: t("bookings.departure"), sortValue: (r) => r.b.departureDate, cell: (r) => <span className="whitespace-nowrap text-[13px]">{fmt.date(r.b.departureDate)}</span> },
    { key: "trav", header: t("bookings.travelers"), align: "center", sortValue: (r) => r.m.travelers, cell: (r) => fmt.number(r.m.travelers) },
    { key: "total", header: t("bookings.total"), align: "end", sortValue: (r) => r.m.gross, cell: (r) => fmt.money(r.m.gross) },
    { key: "paid", header: t("bookings.paid"), align: "end", sortValue: (r) => r.m.paid, cell: (r) => <span className="text-ok">{fmt.money(r.m.paid)}</span> },
    { key: "rem", header: t("bookings.remaining"), align: "end", sortValue: (r) => r.m.remaining, cell: (r) => <span className={r.m.remaining > 0 ? "font-medium text-bad" : "text-muted"}>{fmt.money(r.m.remaining)}</span> },
    { key: "status", header: t("bookings.status"), sortValue: (r) => STATUSES.indexOf(r.b.status), cell: (r) => <BookingStatusBadge status={r.b.status} /> },
    { key: "assigned", header: t("bookings.assigned"), sortValue: (r) => nm(lk.employee.get(r.b.assignedTo ?? "")), cell: (r) => r.b.assignedTo ? <span className="whitespace-nowrap text-[13px]">{nm(lk.employee.get(r.b.assignedTo))}</span> : <span className="text-xs text-warn">{t("common.unassigned")}</span> },
  ];

  const exportCsv = () => {
    downloadCsv(`silkroad-bookings-${new Date().toISOString().slice(0, 10)}.csv`, [
      [t("bookings.ref"), t("bookings.customer"), t("bookings.package"), t("bookings.bookingDate"), t("bookings.departure"), t("bookings.travelers"), t("bookings.total"), t("bookings.paid"), t("bookings.remaining"), t("bookings.status"), t("bookings.assigned")],
      ...rows.map(({ b, m }) => [b.ref, nm(lk.customer.get(b.customerId)), tx(lk.pkg.get(b.packageId)?.name), b.createdAt.slice(0, 10), b.departureDate, m.travelers, m.gross, m.paid, m.remaining, td(`enums.bookingStatus.${b.status}`), nm(lk.employee.get(b.assignedTo ?? ""))]),
    ]);
  };

  const salesTeam = state.employees.filter((e) => e.role === "sales" || e.role === "manager");

  return (
    <>
      <PageHeader
        title={t("bookings.title")}
        description={t("bookings.sub")}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}><Download /> {t("common.exportCsv")}</Button>
            <Button variant="outline" onClick={() => window.print()}><Printer /> {t("common.print")}</Button>
            {can("bookings.manage") && (
              <Button asChild><Link href="/admin/bookings/new"><Plus /> {t("bookings.new")}</Link></Button>
            )}
          </>
        }
      />
      {scoped && (
        <p className="mb-4 flex items-center gap-2 rounded-lg border border-info/20 bg-info-bg px-4 py-2.5 text-[13px] text-info">
          <Info className="size-4" /> {t("shell.scopeAssigned")}
        </p>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(r: Row) => r.b.id}
        onRowClick={(r: Row) => router.push(`/admin/bookings/${r.b.id}`)}
        searchText={(r: Row) => {
          const c = lk.customer.get(r.b.customerId);
          return `${r.b.ref} ${c?.nameEn} ${c?.nameAr} ${c?.phone} ${tx(lk.pkg.get(r.b.packageId)?.name)}`;
        }}
        initialSort={{ key: "created", dir: "desc" }}
        toolbar={
          <>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-44" aria-label={t("bookings.status")}>
              <option value="">{t("bookings.allStatuses")}</option>
              {STATUSES.map((s) => <option key={s} value={s}>{td(`enums.bookingStatus.${s}`)}</option>)}
            </Select>
            <Select value={pkg} onChange={(e) => setPkg(e.target.value)} className="w-52" aria-label={t("bookings.package")}>
              <option value="">{t("bookings.allPackages")}</option>
              {state.packages.map((p) => <option key={p.id} value={p.id}>{tx(p.name)}</option>)}
            </Select>
            <Select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="w-40" aria-label={t("bookings.assigned")}>
              <option value="">{t("bookings.allEmployees")}</option>
              <option value="none">{t("common.unassigned")}</option>
              {salesTeam.map((e) => <option key={e.id} value={e.id}>{nm(e)}</option>)}
            </Select>
            <div className="flex items-center gap-1.5">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-[150px]" aria-label={t("bookings.departureFrom")} title={t("bookings.departureFrom")} />
              <span className="text-muted">–</span>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-[150px]" aria-label={t("bookings.departureTo")} title={t("bookings.departureTo")} />
            </div>
            {(status || pkg || from || to || assignee) && (
              <Button variant="ghost" size="sm" onClick={() => { setStatus(""); setPkg(""); setFrom(""); setTo(""); setAssignee(""); }}>{t("common.clearFilters")}</Button>
            )}
          </>
        }
      />
    </>
  );
}

