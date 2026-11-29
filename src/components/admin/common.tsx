"use client";
import * as React from "react";
import Link from "next/link";
import { ShieldOff, ArrowUpRight, type LucideIcon } from "lucide-react";
import { useI18n, type I18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import type { AppNotification, Permission } from "@/lib/types";
import { EmptyState, Avatar } from "../ui/misc";
import { cn } from "@/lib/utils";

export function PageHeader({
  title, description, actions, className, meta,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  meta?: React.ReactNode;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold leading-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label, value, hint, icon: Icon, accent = "blue", href, className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  accent?: "blue" | "teal" | "orange" | "green" | "red" | "navy";
  href?: string;
  className?: string;
}) {
  const accents = {
    blue: "bg-[#e6f3fc] text-blue-brand",
    teal: "bg-[#e3f7f8] text-teal-brand-dark",
    orange: "bg-warn-bg text-warn",
    green: "bg-ok-bg text-ok",
    red: "bg-bad-bg text-bad",
    navy: "bg-navy-50 text-navy-800",
  };
  const body = (
    <div className={cn("group relative h-full rounded-lg border border-line bg-white p-4 shadow-card transition-colors", href && "hover:border-line-strong", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon && (
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", accents[accent])}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className="mt-2 text-[24px] font-bold leading-none tracking-tight text-ink tabular">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
      {href && <ArrowUpRight className="absolute bottom-3 end-3 size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100" />}
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export function RequirePerm({ perm, children }: { perm: Permission; children: React.ReactNode }) {
  const { can } = usePermissions();
  const { t } = useI18n();
  if (!can(perm)) {
    return (
      <div className="rounded-lg border border-line bg-white">
        <EmptyState icon={ShieldOff} title={t("common.noPermission")} description={t("common.noPermissionHint")} />
      </div>
    );
  }
  return <>{children}</>;
}

/** id → record lookups shared by admin screens */
export function useLookups() {
  const employees = useData((s) => s.employees);
  const customers = useData((s) => s.customers);
  const packages = useData((s) => s.packages);
  const hotels = useData((s) => s.hotels);
  const trips = useData((s) => s.trips);
  const bookings = useData((s) => s.bookings);
  const travelers = useData((s) => s.travelers);
  return React.useMemo(() => {
    const m = <T extends { id: string }>(arr: T[]) => new Map(arr.map((x) => [x.id, x]));
    return {
      employee: m(employees),
      customer: m(customers),
      pkg: m(packages),
      hotel: m(hotels),
      trip: m(trips),
      booking: m(bookings),
      traveler: m(travelers),
    };
  }, [employees, customers, packages, hotels, trips, bookings, travelers]);
}

export function PersonCell({ name, sub, href }: { name: string; sub?: React.ReactNode; href?: string }) {
  const inner = (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar name={name} size={30} />
      <span className="min-w-0">
        <span className={cn("block truncate font-medium text-ink", href && "hover:text-blue-brand")}>{name}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
    </span>
  );
  return href ? <Link href={href} onClick={(e) => e.stopPropagation()}>{inner}</Link> : inner;
}

/** Human name for an audit actor id */
export function useActorName() {
  const { t, nm } = useI18n();
  const lk = useLookups();
  return React.useCallback(
    (actor: string) => {
      if (!actor || actor === "system") return t("activity.system");
      if (actor === "customer") return t("timeline.customer");
      if (actor.startsWith("customer:")) {
        const c = lk.customer.get(actor.slice(9));
        return t("activity.customerActor", { name: c ? nm(c) : "—" });
      }
      const e = lk.employee.get(actor);
      return e ? nm(e) : actor;
    },
    [lk, t, nm]
  );
}

export function notificationText(n: AppNotification, i18n: I18n) {
  const { t, td, fmt, locale } = i18n;
  const p = n.params;
  const name = locale === "ar" ? (p.nameAr as string) || (p.name as string) : (p.name as string);
  return t(`notif.${n.type}`, {
    ...p,
    name: name ?? "",
    amount: typeof p.amount === "number" ? fmt.money(p.amount) : (p.amount ?? ""),
    doc: p.doc ? td(`enums.docType.${p.doc}`) : "",
    status: p.status ? td(`enums.bookingStatus.${p.status}`) : "",
    date: typeof p.date === "string" ? fmt.date(p.date) : "",
  });
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-ink">{children}</h3>
      {action}
    </div>
  );
}

export function Money({ value, className, tone }: { value: number; className?: string; tone?: "ok" | "bad" | "muted" }) {
  const { fmt } = useI18n();
  return (
    <span className={cn("tabular whitespace-nowrap", tone === "ok" && "text-ok", tone === "bad" && "text-bad", tone === "muted" && "text-muted", className)}>
      {fmt.money(value)}
    </span>
  );
}
