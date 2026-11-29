"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Plus, Repeat, Info, UserPlus, Users, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { bookingMoney } from "@/lib/business";
import { downloadCsv, sum } from "@/lib/utils";
import { CITIES } from "@/lib/seed-content";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/data-table";
import { KpiCard, PageHeader, PersonCell, RequirePerm, useLookups } from "@/components/admin/common";
import { CustomerDialog } from "@/components/admin/dialogs/customer-dialog";
import type { CustomerType } from "@/lib/types";

export default function CustomersPage() {
  return (
    <RequirePerm perm="customers.view">
      <Customers />
    </RequirePerm>
  );
}

function Customers() {
  const { t, td, nm, fmt, dir } = useI18n();
  const router = useRouter();
  const state = useData();
  const { staff, can } = usePermissions();
  const lk = useLookups();
  const [type, setType] = React.useState<CustomerType | "">("");
  const [source, setSource] = React.useState("");
  const [segment, setSegment] = React.useState("");
  const [assignee, setAssignee] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const scoped = staff?.role === "sales";

  const all = React.useMemo(() => {
    return state.customers.map((c) => {
      const bks = state.bookings.filter((b) => b.customerId === c.id);
      const live = bks.filter((b) => b.status !== "cancelled");
      return {
        c,
        count: live.length,
        value: sum(live, (b) => bookingMoney(state, b).gross),
        paid: sum(bks, (b) => bookingMoney(state, b).paid),
        last: c.communications[0]?.at,
      };
    });
  }, [state]);

  const rows = all
    .filter((r) => !scoped || !r.c.assignedTo || r.c.assignedTo === staff?.id)
    .filter((r) => !type || r.c.type === type)
    .filter((r) => !source || r.c.source === source)
    .filter((r) => !assignee || r.c.assignedTo === assignee)
    .filter((r) => !segment || (segment === "repeat" ? r.count > 1 : segment === "booked" ? r.count > 0 : r.count === 0));
  type Row = (typeof rows)[number];
  const cityName = (k: string) => CITIES.find((c) => c.key === k)?.[dir === "rtl" ? "ar" : "en"] ?? k;

  const columns: Column<Row>[] = [
    { key: "name", header: t("customers.fullName"), sortValue: (r) => nm(r.c), cell: (r) => <PersonCell name={nm(r.c)} sub={<span dir="ltr">{r.c.phone}</span>} /> },
    { key: "code", header: t("customers.code"), sortValue: (r) => r.c.code, cell: (r) => <span className="font-mono text-xs text-muted" dir="ltr">{r.c.code}</span> },
    { key: "city", header: t("common.city"), sortValue: (r) => r.c.city, cell: (r) => <span className="text-[13px]">{cityName(r.c.city)}<span className="block text-xs text-muted">{td(`countries.${r.c.nationality}`)}</span></span> },
    { key: "type", header: t("customers.type"), sortValue: (r) => r.c.type, cell: (r) => <Badge tone={r.c.type === "vip" ? "warn" : r.c.type === "corporate" ? "info" : "neutral"}>{td(`enums.customerType.${r.c.type}`)}</Badge> },
    {
      key: "bookings", header: t("customers.bookings"), align: "center", sortValue: (r) => r.count,
      cell: (r) => r.count === 0 ? <Badge tone="neutral">{t("customers.lead")}</Badge> : <span className="inline-flex items-center gap-1.5">{fmt.number(r.count)}{r.count > 1 && <Badge tone="teal" icon={Repeat}>{t("customers.repeat")}</Badge>}</span>,
    },
    { key: "value", header: t("customers.lifetimeValue"), align: "end", sortValue: (r) => r.value, cell: (r) => (r.value ? fmt.money(r.value) : <span className="text-muted">—</span>) },
    { key: "paid", header: t("customers.totalSpent"), align: "end", sortValue: (r) => r.paid, cell: (r) => (r.paid ? <span className="text-ok">{fmt.money(r.paid)}</span> : <span className="text-muted">—</span>) },
    { key: "assigned", header: t("common.assignedTo"), sortValue: (r) => r.c.assignedTo ?? "", cell: (r) => <span className="text-[13px]">{r.c.assignedTo ? nm(lk.employee.get(r.c.assignedTo)) : <span className="text-warn">{t("common.unassigned")}</span>}</span> },
    { key: "reg", header: t("customers.registered"), sortValue: (r) => r.c.registeredAt, cell: (r) => <span className="whitespace-nowrap text-[13px] text-ink-soft">{fmt.date(r.c.registeredAt)}</span> },
  ];

  const exportCsv = () =>
    downloadCsv(`silkroad-customers-${new Date().toISOString().slice(0, 10)}.csv`, [
      [t("customers.code"), t("common.nameEn"), t("common.nameAr"), t("common.phone"), t("common.email"), t("customers.nationality"), t("common.city"), t("customers.type"), t("customers.source"), t("customers.bookings"), t("customers.lifetimeValue"), t("customers.totalSpent"), t("customers.registered")],
      ...rows.map((r) => [r.c.code, r.c.nameEn, r.c.nameAr, r.c.phone, r.c.email, r.c.nationality, cityName(r.c.city), td(`enums.customerType.${r.c.type}`), td(`enums.customerSource.${r.c.source}`), r.count, r.value, r.paid, r.c.registeredAt.slice(0, 10)]),
    ]);

  const repeatCount = all.filter((r) => r.count > 1).length;
  const leads = all.filter((r) => r.count === 0).length;
  const thisMonth = new Date().toISOString().slice(0, 7);

  return (
    <>
      <PageHeader
        title={t("customers.title")}
        description={t("customers.sub")}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}><Download /> {t("common.exportCsv")}</Button>
            {can("customers.manage") && <Button onClick={() => setOpen(true)}><Plus /> {t("customers.new")}</Button>}
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("overview.totalCustomers")} value={fmt.number(all.length)} hint={t("overview.newThisMonth", { n: fmt.number(all.filter((r) => r.c.registeredAt.startsWith(thisMonth)).length) })} icon={Users} accent="blue" />
        <KpiCard label={t("customers.withBookings")} value={fmt.number(all.length - leads)} icon={Wallet} accent="green" />
        <KpiCard label={t("customers.repeatOnly")} value={fmt.number(repeatCount)} icon={Repeat} accent="teal" />
        <KpiCard label={t("customers.leadsOnly")} value={fmt.number(leads)} icon={UserPlus} accent="orange" />
      </div>
      {scoped && <p className="mb-4 flex items-center gap-2 rounded-lg border border-info/20 bg-info-bg px-4 py-2.5 text-[13px] text-info"><Info className="size-4" /> {t("shell.scopeAssigned")}</p>}
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(r: Row) => r.c.id}
        onRowClick={(r: Row) => router.push(`/admin/customers/${r.c.id}`)}
        searchText={(r: Row) => `${r.c.nameEn} ${r.c.nameAr} ${r.c.phone} ${r.c.email} ${r.c.code} ${r.c.passportNo} ${r.c.nationalId}`}
        initialSort={{ key: "reg", dir: "desc" }}
        toolbar={
          <>
            <Select value={segment} onChange={(e) => setSegment(e.target.value)} className="w-44">
              <option value="">{t("common.all")}</option>
              <option value="booked">{t("customers.withBookings")}</option>
              <option value="repeat">{t("customers.repeatOnly")}</option>
              <option value="leads">{t("customers.leadsOnly")}</option>
            </Select>
            <Select value={type} onChange={(e) => setType(e.target.value as CustomerType | "")} className="w-36">
              <option value="">{t("customers.allTypes")}</option>
              {(["individual", "family", "corporate", "vip"] as const).map((x) => <option key={x} value={x}>{td(`enums.customerType.${x}`)}</option>)}
            </Select>
            <Select value={source} onChange={(e) => setSource(e.target.value)} className="w-40">
              <option value="">{t("customers.allSources")}</option>
              {(["website", "office", "phone", "referral", "social"] as const).map((x) => <option key={x} value={x}>{td(`enums.customerSource.${x}`)}</option>)}
            </Select>
            {!scoped && (
              <Select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="w-40">
                <option value="">{t("bookings.allEmployees")}</option>
                {state.employees.filter((e) => e.role === "sales" || e.role === "manager").map((e) => <option key={e.id} value={e.id}>{nm(e)}</option>)}
              </Select>
            )}
          </>
        }
      />
      <CustomerDialog open={open} onOpenChange={setOpen} onSaved={(id) => router.push(`/admin/customers/${id}`)} />
    </>
  );
}
