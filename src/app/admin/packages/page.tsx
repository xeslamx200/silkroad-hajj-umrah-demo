"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, Eye, EyeOff, ExternalLink, MoreHorizontal, Pencil, Plus, Trash2, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { bookingMoney, minPrice, nextDeparture, packageSeats, packageStatus } from "@/lib/business";
import { sum } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Dropdown, DropdownItem, DropdownSeparator, Progress, Badge } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/dialog";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, RequirePerm } from "@/components/admin/common";
import { PackageStatusBadge } from "@/components/status";
import type { PackageCategory, TravelPackage } from "@/lib/types";

export default function PackagesPage() {
  return (
    <RequirePerm perm="packages.view">
      <PackagesList />
    </RequirePerm>
  );
}

function PackagesList() {
  const { t, td, tx, fmt } = useI18n();
  const router = useRouter();
  const state = useData();
  const setPublish = useData((s) => s.setPublish);
  const deletePackage = useData((s) => s.deletePackage);
  const { can } = usePermissions();
  const [cat, setCat] = React.useState<PackageCategory | "">("");
  const [pub, setPub] = React.useState("");
  const [del, setDel] = React.useState<TravelPackage | null>(null);
  const manage = can("packages.manage");

  const rows = state.packages
    .filter((p) => (!cat || p.category === cat) && (!pub || p.publish === pub))
    .map((p) => {
      const live = state.bookings.filter((b) => b.packageId === p.id && b.status !== "cancelled");
      return {
        p,
        status: packageStatus(state, p),
        seats: packageSeats(state, p),
        revenue: sum(live, (b) => bookingMoney(state, b).gross),
        count: live.length,
        next: nextDeparture(p),
      };
    });
  type Row = (typeof rows)[number];

  const doPublish = (p: TravelPackage, s: TravelPackage["publish"]) => {
    setPublish(p.id, s);
    toast.success(s === "published" ? t("packagesAdmin.published") : s === "archived" ? t("packagesAdmin.archived") : t("packagesAdmin.unpublished"));
  };

  const columns: Column<Row>[] = [
    {
      key: "name", header: t("common.name"), sortValue: (r) => tx(r.p.name),
      cell: (r) => (
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md bg-subtle"><Image src={r.p.image} alt="" fill sizes="64px" className="object-cover" unoptimized={r.p.image.startsWith("data:")} /></div>
          <div className="min-w-0">
            <p className="truncate font-medium">{tx(r.p.name)}</p>
            <p className="font-mono text-xs text-muted" dir="ltr">{r.p.code}</p>
          </div>
        </div>
      ),
    },
    { key: "cat", header: t("common.category"), sortValue: (r) => r.p.category, cell: (r) => <div className="text-[13px]"><p>{td(`enums.packageCategory.${r.p.category}`)}</p><p className="text-xs text-muted">{td(`enums.tier.${r.p.tier}`)} · {t("common.days", { n: r.p.durationDays })}</p></div> },
    { key: "next", header: t("compare.nextDeparture"), sortValue: (r) => r.next?.date ?? "", cell: (r) => <div className="text-[13px]">{r.next ? fmt.date(r.next.date) : "—"}{r.p.departures.length > 1 && <p className="text-xs text-muted">+{fmt.number(r.p.departures.length - 1)}</p>}</div> },
    {
      key: "occ", header: t("packagesAdmin.occupancy"), sortValue: (r) => r.seats.booked / Math.max(1, r.seats.total),
      cell: (r) => (
        <div className="w-32">
          <div className="flex justify-between text-xs"><span className="tabular">{fmt.number(r.seats.booked)} / {fmt.number(r.seats.total)}</span><span className="text-muted tabular">{fmt.percent((r.seats.booked / Math.max(1, r.seats.total)) * 100)}</span></div>
          <Progress className="mt-1" value={(r.seats.booked / Math.max(1, r.seats.total)) * 100} tone={r.status === "fully_booked" ? "bad" : r.status === "almost_full" ? "warn" : "info"} />
        </div>
      ),
    },
    { key: "price", header: t("packagesAdmin.lowestPrice"), align: "end", sortValue: (r) => minPrice(r.p), cell: (r) => fmt.money(minPrice(r.p)) },
    { key: "rev", header: t("packagesAdmin.revenue"), align: "end", sortValue: (r) => r.revenue, cell: (r) => <div><p>{fmt.moneyCompact(r.revenue)}</p><p className="text-xs text-muted">{fmt.number(r.count)} {t("packagesAdmin.bookingsCount")}</p></div> },
    { key: "status", header: t("common.status"), sortValue: (r) => r.status, cell: (r) => <div className="flex flex-col items-start gap-1"><PackageStatusBadge status={r.status} />{r.p.publish === "published" && <Badge tone="teal" dot>{t("enums.publish.published")}</Badge>}</div> },
    {
      key: "actions", header: "", cell: (r) => (
        <div onClick={(e) => e.stopPropagation()} className="text-end">
          <Dropdown trigger={<Button variant="ghost" size="icon-sm" aria-label={t("common.actions")}><MoreHorizontal /></Button>}>
            {manage && <DropdownItem icon={Pencil} onSelect={() => router.push(`/admin/packages/${r.p.id}`)}>{t("common.edit")}</DropdownItem>}
            <DropdownItem icon={ExternalLink} onSelect={() => window.open(`/packages/${r.p.id}`, "_blank")}>{t("packagesAdmin.viewOnSite")}</DropdownItem>
            {manage && (
              <>
                <DropdownSeparator />
                {r.p.publish !== "published" && <DropdownItem icon={Eye} onSelect={() => doPublish(r.p, "published")}>{t("packagesAdmin.publish")}</DropdownItem>}
                {r.p.publish === "published" && <DropdownItem icon={EyeOff} onSelect={() => doPublish(r.p, "draft")}>{t("packagesAdmin.unpublish")}</DropdownItem>}
                {r.p.publish !== "archived" ? (
                  <DropdownItem icon={Archive} onSelect={() => doPublish(r.p, "archived")}>{t("packagesAdmin.archive")}</DropdownItem>
                ) : (
                  <DropdownItem icon={RotateCcw} onSelect={() => doPublish(r.p, "draft")}>{t("packagesAdmin.restore")}</DropdownItem>
                )}
                <DropdownItem icon={Trash2} tone="danger" onSelect={() => setDel(r.p)}>{t("common.delete")}</DropdownItem>
              </>
            )}
          </Dropdown>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("packagesAdmin.title")}
        description={t("packagesAdmin.sub")}
        actions={manage && <Button asChild><Link href="/admin/packages/new"><Plus /> {t("packagesAdmin.new")}</Link></Button>}
      />
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(r: Row) => r.p.id}
        onRowClick={manage ? (r: Row) => router.push(`/admin/packages/${r.p.id}`) : undefined}
        searchText={(r: Row) => `${r.p.name.ar} ${r.p.name.en} ${r.p.code}`}
        initialSort={{ key: "next", dir: "asc" }}
        toolbar={
          <>
            <Select value={cat} onChange={(e) => setCat(e.target.value as PackageCategory | "")} className="w-44">
              <option value="">{t("packagesAdmin.allCategories")}</option>
              {(["hajj", "ramadan_umrah", "regular_umrah"] as const).map((c) => <option key={c} value={c}>{td(`enums.packageCategory.${c}`)}</option>)}
            </Select>
            <Select value={pub} onChange={(e) => setPub(e.target.value)} className="w-40">
              <option value="">{t("packagesAdmin.allStates")}</option>
              {(["draft", "published", "archived"] as const).map((c) => <option key={c} value={c}>{td(`enums.publish.${c}`)}</option>)}
            </Select>
          </>
        }
      />
      <ConfirmDialog
        open={!!del}
        onOpenChange={(v) => !v && setDel(null)}
        title={t("common.confirmDelete")}
        description={t("packagesAdmin.deleteConfirm")}
        confirmLabel={t("common.yesDelete")}
        onConfirm={() => {
          const r = deletePackage(del!.id);
          toast.success(r === "archived" ? t("packagesAdmin.archivedInstead") : t("packagesAdmin.deleted"));
          setDel(null);
        }}
      />
    </>
  );
}
