"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, CalendarCheck2, Users, UsersRound, Package, Route, Hotel, Plane, BusFront, FileText, Wallet,
  Receipt, BarChart3, IdCard, Bell, Settings, History, PanelLeftClose, PanelLeftOpen, Search, Menu, LogOut,
  Globe, RefreshCw, FlaskConical, ChevronLeft, ChevronRight, type LucideIcon,
} from "lucide-react";
import { useI18n, type TKey } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { logout, usePermissions } from "@/lib/session";
import type { Permission } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Logo } from "../brand/logo";
import { LangSwitch } from "../lang-switch";
import { Sheet } from "../ui/dialog";
import { Avatar, Dropdown, DropdownItem, DropdownLabel, DropdownSeparator, Tooltip } from "../ui/misc";
import { notificationText } from "./common";

type NavItem = { href: string; key: TKey; icon: LucideIcon; perm?: Permission; badge?: "bookings" | "documents" | "notifications" };
const NAV: { group: TKey; items: NavItem[] }[] = [
  { group: "navGroups.main", items: [{ href: "/admin", key: "modules.overview", icon: LayoutDashboard, perm: "overview.view" }] },
  {
    group: "navGroups.sales",
    items: [
      { href: "/admin/bookings", key: "modules.bookings", icon: CalendarCheck2, perm: "bookings.view", badge: "bookings" },
      { href: "/admin/customers", key: "modules.customers", icon: Users, perm: "customers.view" },
      { href: "/admin/travelers", key: "modules.travelers", icon: UsersRound, perm: "travelers.view" },
    ],
  },
  {
    group: "navGroups.operations",
    items: [
      { href: "/admin/packages", key: "modules.packages", icon: Package, perm: "packages.view" },
      { href: "/admin/trips", key: "modules.trips", icon: Route, perm: "trips.view" },
      { href: "/admin/hotels", key: "modules.hotels", icon: Hotel, perm: "hotels.view" },
      { href: "/admin/flights", key: "modules.flights", icon: Plane, perm: "flights.view" },
      { href: "/admin/transport", key: "modules.transport", icon: BusFront, perm: "transport.view" },
      { href: "/admin/documents", key: "modules.documents", icon: FileText, perm: "documents.view", badge: "documents" },
    ],
  },
  {
    group: "navGroups.finance",
    items: [
      { href: "/admin/payments", key: "modules.payments", icon: Wallet, perm: "payments.view" },
      { href: "/admin/expenses", key: "modules.expenses", icon: Receipt, perm: "expenses.view" },
      { href: "/admin/reports", key: "modules.reports", icon: BarChart3, perm: "reports.view" },
    ],
  },
  {
    group: "navGroups.admin",
    items: [
      { href: "/admin/employees", key: "modules.employees", icon: IdCard, perm: "employees.view" },
      { href: "/admin/notifications", key: "modules.notifications", icon: Bell, badge: "notifications" },
      { href: "/admin/settings", key: "modules.settings", icon: Settings, perm: "settings.manage" },
      { href: "/admin/activity", key: "modules.activity", icon: History, perm: "activity.view" },
    ],
  },
];

function useBadges() {
  const bookings = useData((s) => s.bookings);
  const documents = useData((s) => s.documents);
  const notifications = useData((s) => s.notifications);
  return {
    bookings: bookings.filter((b) => b.status === "new").length,
    documents: documents.filter((d) => d.status === "uploaded" || d.status === "under_review").length,
    notifications: notifications.filter((n) => n.audience === "staff" && !n.read).length,
  };
}

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { t, fmt } = useI18n();
  const pathname = usePathname();
  const { can } = usePermissions();
  const badges = useBadges();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <nav className="scroll-thin flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.perm || can(i.perm));
        if (!items.length) return null;
        return (
          <div key={g.group} className="mb-5">
            {!collapsed && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wide text-white/35">{t(g.group)}</p>}
            <ul className="space-y-0.5">
              {items.map((i) => {
                const active = isActive(i.href);
                const count = i.badge ? badges[i.badge] : 0;
                const link = (
                  <Link
                    href={i.href}
                    onClick={onNavigate}
                    className={cn(
                      "relative flex h-9 items-center gap-3 rounded-md px-3 text-[13.5px] font-medium transition-colors",
                      active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                      collapsed && "justify-center px-0"
                    )}
                  >
                    {active && <span className="absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-sky-brand" />}
                    <i.icon className="size-[18px] shrink-0" />
                    {!collapsed && <span className="flex-1 truncate">{t(i.key)}</span>}
                    {count > 0 &&
                      (collapsed ? (
                        <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-orange-brand" />
                      ) : (
                        <span className="rounded-full bg-orange-brand px-1.5 text-[11px] font-bold leading-[18px] text-navy-900 tabular">{fmt.number(count)}</span>
                      ))}
                  </Link>
                );
                return <li key={i.href}>{collapsed ? <Tooltip content={t(i.key)} side="left">{link}</Tooltip> : link}</li>;
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function GlobalSearch() {
  const { t, nm, tx } = useI18n();
  const router = useRouter();
  const { can } = usePermissions();
  const bookings = useData((s) => s.bookings);
  const customers = useData((s) => s.customers);
  const travelers = useData((s) => s.travelers);
  const packages = useData((s) => s.packages);
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const results = React.useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { href: string; title: string; sub: string; kind: string }[] = [];
    if (can("bookings.view")) {
      for (const b of bookings) {
        const c = customers.find((x) => x.id === b.customerId);
        if (b.ref.toLowerCase().includes(s) || c?.nameEn.toLowerCase().includes(s) || c?.nameAr.includes(q.trim())) {
          out.push({ href: `/admin/bookings/${b.id}`, title: b.ref, sub: `${c ? nm(c) : ""} · ${tx(packages.find((p) => p.id === b.packageId)?.name)}`, kind: t("modules.bookings") });
        }
        if (out.length > 5) break;
      }
    }
    if (can("customers.view")) {
      let n = 0;
      for (const c of customers) {
        if (c.nameEn.toLowerCase().includes(s) || c.nameAr.includes(q.trim()) || c.phone.replace(/\s/g, "").includes(s.replace(/\s/g, "")) || c.code.toLowerCase().includes(s)) {
          out.push({ href: `/admin/customers/${c.id}`, title: nm(c), sub: `${c.code} · ⁦${c.phone}⁩`, kind: t("modules.customers") });
          if (++n >= 5) break;
        }
      }
    }
    if (can("travelers.view")) {
      let n = 0;
      for (const tr of travelers) {
        if (tr.passportNo.toLowerCase().includes(s) || tr.nameEn.toLowerCase().includes(s) || tr.nameAr.includes(q.trim())) {
          out.push({ href: `/admin/bookings/${tr.bookingId}`, title: nm(tr), sub: tr.passportNo, kind: t("modules.travelers") });
          if (++n >= 5) break;
        }
      }
    }
    return out.slice(0, 12);
  }, [q, bookings, customers, travelers, packages, can, nm, tx, t]);

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) { router.push(results[0].href); setOpen(false); setQ(""); }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder={t("shell.searchPlaceholder")}
        aria-label={t("common.search")}
        className="h-9 w-full rounded-md border border-line bg-canvas ps-9 pe-3 text-sm placeholder:text-muted focus:border-blue-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-brand/15"
      />
      {open && q.trim().length >= 2 && (
        <div className="absolute inset-x-0 top-11 z-50 max-h-[420px] overflow-y-auto rounded-lg border border-line bg-white p-1 shadow-pop">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">{t("shell.noSearchResults")}</p>
          ) : (
            results.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => { router.push(r.href); setOpen(false); setQ(""); }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-start hover:bg-subtle"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{r.title}</span>
                  <span className="block truncate text-xs text-muted">{r.sub}</span>
                </span>
                <span className="shrink-0 rounded bg-subtle px-1.5 py-0.5 text-[11px] text-ink-soft">{r.kind}</span>
              </button>
            ))
          )}
        </div>
      )}
      {open && q.trim().length < 2 && q.length > 0 && (
        <div className="absolute inset-x-0 top-11 z-50 rounded-lg border border-line bg-white px-3 py-3 text-xs text-muted shadow-pop">{t("shell.searchHint")}</div>
      )}
    </div>
  );
}

function NotificationsMenu() {
  const i18n = useI18n();
  const { t, fmt } = i18n;
  const router = useRouter();
  const notifications = useData((s) => s.notifications);
  const markRead = useData((s) => s.markRead);
  const markAllRead = useData((s) => s.markAllRead);
  const staff = notifications.filter((n) => n.audience === "staff");
  const unread = staff.filter((n) => !n.read).length;
  return (
    <Dropdown
      className="w-[360px] p-0"
      trigger={
        <button type="button" className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-ink-soft hover:bg-subtle hover:text-ink" aria-label={t("shell.notifications")}>
          <Bell className="size-[18px]" />
          {unread > 0 && <span className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-brand px-1 text-[10px] font-bold text-white tabular">{fmt.number(Math.min(unread, 99))}</span>}
        </button>
      }
    >
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <span className="text-sm font-semibold">{t("shell.notifications")}</span>
        {unread > 0 && (
          <button type="button" onClick={() => markAllRead("staff")} className="cursor-pointer text-xs font-medium text-blue-brand hover:underline">{t("shell.markAllRead")}</button>
        )}
      </div>
      <div className="max-h-[380px] overflow-y-auto">
        {staff.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">{t("shell.noNotifications")}</p>}
        {staff.slice(0, 8).map((n) => (
          <DropdownItem key={n.id} onSelect={() => { markRead(n.id); if (n.link) router.push(n.link); }}>
            <span className="flex w-full items-start gap-2.5">
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-blue-brand")} />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[13px] leading-snug", !n.read && "font-medium")}>{notificationText(n, i18n)}</span>
                <span className="mt-0.5 block text-[11px] text-muted">{fmt.relative(n.at)}</span>
              </span>
            </span>
          </DropdownItem>
        ))}
      </div>
      <div className="border-t border-line p-1">
        <DropdownItem onSelect={() => router.push("/admin/notifications")}>{t("common.viewAll")}</DropdownItem>
      </div>
    </Dropdown>
  );
}

function Breadcrumbs() {
  const { t } = useI18n();
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);
  const mod = parts[1];
  const Sep = useI18n().dir === "rtl" ? ChevronLeft : ChevronRight;
  const crumbs: { label: string; href?: string }[] = [{ label: t("shell.home"), href: "/admin" }];
  if (mod) crumbs.push({ label: t(`modules.${mod}` as TKey), href: `/admin/${mod}` });
  if (parts[2]) crumbs.push({ label: parts[2] === "new" ? t("common.create") : t("common.details") });
  if (!mod) crumbs[0] = { label: t("modules.overview") };
  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[13px] md:flex">
      {crumbs.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <Sep className="size-3.5 text-muted" />}
          {c.href && i < crumbs.length - 1 ? (
            <Link href={c.href} className="text-muted hover:text-ink">{c.label}</Link>
          ) : (
            <span className="font-medium text-ink">{c.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t, td, nm, tx, dir } = useI18n();
  const router = useRouter();
  const collapsed = usePrefs((s) => s.sidebarCollapsed);
  const toggle = usePrefs((s) => s.toggleSidebar);
  const { staff } = usePermissions();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const CollapseIcon = (dir === "rtl") !== collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="app-root flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside className={cn("no-print sticky top-0 hidden h-screen shrink-0 flex-col bg-navy-900 transition-[width] duration-200 lg:flex", collapsed ? "w-[72px]" : "w-[256px]")}>
        <div className={cn("flex h-[76px] items-center border-b border-white/5", collapsed ? "justify-center" : "px-5")}>
          <Link href="/admin" aria-label={t("brand.full")}>
            {collapsed ? <Logo variant="mark" height={34} /> : <Logo variant="dark" height={56} />}
          </Link>
        </div>
        <SidebarNav collapsed={collapsed} />
        <div className="border-t border-white/5 p-3">
          <button
            type="button"
            onClick={toggle}
            className={cn("flex h-9 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-[13px] text-white/50 hover:bg-white/5 hover:text-white", collapsed && "justify-center px-0")}
            aria-label={collapsed ? t("shell.expand") : t("shell.collapse")}
          >
            <CollapseIcon className="size-[18px]" />
            {!collapsed && t("shell.collapse")}
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen} title={t("nav.menu")}>
        <div className="flex min-h-full flex-col bg-navy-900">
          <div className="flex h-[76px] items-center px-5"><Logo variant="dark" height={52} /></div>
          <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </div>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="no-print flex items-center justify-center gap-2 bg-navy-950 px-4 py-1.5 text-center text-[12px] text-orange-brand">
          <FlaskConical className="size-3.5 shrink-0" /> {t("shell.demoBanner")}
        </div>
        <header className="no-print sticky top-0 z-30 flex h-[60px] items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setMobileOpen(true)} className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-ink-soft hover:bg-subtle lg:hidden" aria-label={t("nav.menu")}>
            <Menu className="size-5" />
          </button>
          <Breadcrumbs />
          <div className="flex flex-1 justify-center px-2">
            <GlobalSearch />
          </div>
          <div className="flex items-center gap-1">
            <LangSwitch tone="light" className="hidden sm:inline-flex" />
            <NotificationsMenu />
            {staff && (
              <Dropdown
                trigger={
                  <button type="button" className="flex cursor-pointer items-center gap-2 rounded-md py-1 ps-1 pe-2 hover:bg-subtle">
                    <Avatar name={staff.nameEn} size={32} />
                    <span className="hidden text-start leading-tight xl:block">
                      <span className="block text-[13px] font-semibold">{nm(staff)}</span>
                      <span className="block text-[11px] text-muted">{td(`enums.role.${staff.role}`)}</span>
                    </span>
                  </button>
                }
              >
                <DropdownLabel>
                  {t("shell.signedInAs")}
                  <span className="block text-sm font-semibold text-ink">{nm(staff)}</span>
                  <span className="block text-xs">{tx(staff.title)}</span>
                </DropdownLabel>
                <DropdownSeparator />
                <DropdownItem icon={Globe} onSelect={() => router.push("/")}>{t("shell.viewSite")}</DropdownItem>
                <DropdownItem icon={RefreshCw} onSelect={() => { logout(); router.push("/login"); }}>{t("shell.switchAccount")}</DropdownItem>
                <DropdownSeparator />
                <DropdownItem icon={LogOut} tone="danger" onSelect={() => { logout(); router.push("/"); }}>{t("common.logout")}</DropdownItem>
              </Dropdown>
            )}
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { staff } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  React.useEffect(() => {
    if (!staff) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [staff, router, pathname]);
  if (!staff) return null;
  return <AdminShell>{children}</AdminShell>;
}

