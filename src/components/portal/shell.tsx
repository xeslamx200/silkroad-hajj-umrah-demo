"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, CalendarCheck2, Wallet, FileText, Bell, UserRound, LogOut, Globe, FlaskConical } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { logout, useCustomerSession } from "@/lib/session";
import { Logo } from "../brand/logo";
import { LangSwitch } from "../lang-switch";
import { Avatar, Dropdown, DropdownItem, DropdownLabel, DropdownSeparator } from "../ui/misc";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/portal", key: "portal.nav.dashboard", icon: LayoutDashboard },
  { href: "/portal/bookings", key: "portal.nav.bookings", icon: CalendarCheck2 },
  { href: "/portal/payments", key: "portal.nav.payments", icon: Wallet },
  { href: "/portal/documents", key: "portal.nav.documents", icon: FileText },
  { href: "/portal/notifications", key: "portal.nav.notifications", icon: Bell },
  { href: "/portal/profile", key: "portal.nav.profile", icon: UserRound },
] as const;

export function PortalGuard({ children }: { children: React.ReactNode }) {
  const me = useCustomerSession();
  const router = useRouter();
  const pathname = usePathname();
  React.useEffect(() => {
    if (!me) router.replace(`/login?as=customer&next=${encodeURIComponent(pathname)}`);
  }, [me, router, pathname]);
  if (!me) return null;
  return <PortalShell>{children}</PortalShell>;
}

function PortalShell({ children }: { children: React.ReactNode }) {
  const { t, nm, fmt } = useI18n();
  const me = useCustomerSession()!;
  const pathname = usePathname();
  const router = useRouter();
  const unread = useData((s) => s.notifications.filter((n) => n.audience === "customer" && n.customerId === me.id && !n.read).length);
  const isActive = (href: string) => (href === "/portal" ? pathname === "/portal" : pathname.startsWith(href));

  return (
    <div className="app-root min-h-screen bg-canvas">
      <div className="no-print flex items-center justify-center gap-2 bg-navy-950 px-4 py-1.5 text-[12px] text-orange-brand">
        <FlaskConical className="size-3.5" /> {t("shell.demoBanner")}
      </div>
      <header className="no-print navy-pattern">
        <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label={t("brand.full")}><Logo variant="dark" height={58} /></Link>
          <div className="flex items-center gap-1.5">
            <LangSwitch className="hidden sm:inline-flex" />
            <Dropdown
              trigger={
                <button type="button" className="flex cursor-pointer items-center gap-2 rounded-md py-1 ps-1 pe-2 text-white hover:bg-white/10">
                  <Avatar name={me.nameEn} size={34} />
                  <span className="hidden text-start leading-tight sm:block">
                    <span className="block text-sm font-semibold">{nm(me)}</span>
                    <span className="block text-[11px] text-white/60">{t("portal.title")}</span>
                  </span>
                </button>
              }
            >
              <DropdownLabel><span className="block text-sm font-semibold text-ink">{nm(me)}</span><span dir="ltr">{me.email}</span></DropdownLabel>
              <DropdownSeparator />
              <DropdownItem icon={UserRound} onSelect={() => router.push("/portal/profile")}>{t("portal.nav.profile")}</DropdownItem>
              <DropdownItem icon={Globe} onSelect={() => router.push("/")}>{t("shell.viewSite")}</DropdownItem>
              <DropdownSeparator />
              <DropdownItem icon={LogOut} tone="danger" onSelect={() => { logout(); router.push("/"); }}>{t("common.logout")}</DropdownItem>
            </Dropdown>
          </div>
        </div>
        <nav className="mx-auto max-w-6xl px-2 sm:px-4" aria-label={t("portal.title")}>
          <ul className="scroll-thin flex gap-1 overflow-x-auto">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={cn(
                    "relative flex h-11 items-center gap-2 whitespace-nowrap px-3 text-sm font-medium transition-colors",
                    isActive(n.href) ? "text-white" : "text-white/60 hover:text-white"
                  )}
                >
                  <n.icon className="size-4" />
                  {t(n.key)}
                  {n.href === "/portal/notifications" && unread > 0 && <span className="rounded-full bg-orange-brand px-1.5 text-[11px] font-bold text-navy-900 tabular">{fmt.number(unread)}</span>}
                  {isActive(n.href) && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-sky-brand" />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
