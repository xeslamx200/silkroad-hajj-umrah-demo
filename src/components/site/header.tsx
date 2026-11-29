"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, Mail, GitCompareArrows, UserRound, LayoutDashboard, X, FlaskConical } from "lucide-react";
import { Logo } from "../brand/logo";
import { Button } from "../ui/button";
import { Sheet } from "../ui/dialog";
import { LangSwitch } from "../lang-switch";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useData } from "@/lib/store";
import { useCustomerSession, useStaff } from "@/lib/session";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", key: "nav.home" },
  { href: "/umrah", key: "nav.umrah" },
  { href: "/hajj", key: "nav.hajj" },
  { href: "/services", key: "nav.services" },
  { href: "/about", key: "nav.about" },
  { href: "/contact", key: "nav.contact" },
] as const;

export function SiteHeader() {
  const { t } = useI18n();
  const pathname = usePathname();
  const compare = usePrefs((s) => s.compare);
  const settings = useData((s) => s.settings);
  const staff = useStaff();
  const customer = useCustomerSession();
  const [open, setOpen] = React.useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const accountLink = staff ? (
    <Button asChild variant="outline-light" size="sm">
      <Link href="/admin">
        <LayoutDashboard /> {t("nav.dashboard")}
      </Link>
    </Button>
  ) : customer ? (
    <Button asChild variant="outline-light" size="sm">
      <Link href="/portal">
        <UserRound /> {t("nav.myAccount")}
      </Link>
    </Button>
  ) : (
    <Button asChild variant="outline-light" size="sm">
      <Link href="/login">
        <UserRound /> {t("nav.login")}
      </Link>
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 no-print">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-ink">
        {t("nav.skip")}
      </a>
      <div className="hidden bg-navy-950 text-[12.5px] text-white/65 md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5" dir="ltr">
              <Phone className="size-3.5" /> {settings.companyPhone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-3.5" /> {settings.companyEmail}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-orange-brand/90">
            <FlaskConical className="size-3.5" /> {t("common.demoMode")}
          </span>
        </div>
      </div>
      <div className="border-b border-white/5 bg-navy-900/95 backdrop-blur supports-[backdrop-filter]:bg-navy-900/90">
        <div className="mx-auto flex h-[84px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center" aria-label={t("brand.full")}>
            <Logo variant="dark" height={68} priority />
          </Link>
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-md px-3 py-2 text-[14.5px] font-medium transition-colors",
                  isActive(l.href) ? "text-white" : "text-white/65 hover:text-white"
                )}
              >
                {t(l.key)}
                {isActive(l.href) && <span className="mx-auto mt-1 block h-0.5 w-4 rounded-full bg-sky-brand" />}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            {compare.length > 0 && (
              <Link
                href="/compare"
                className="hidden h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                <GitCompareArrows className="size-4" />
                {t("nav.compare", { n: compare.length })}
              </Link>
            )}
            <LangSwitch className="hidden sm:inline-flex" />
            <div className="hidden md:block">{accountLink}</div>
            <Button asChild variant="sky" size="md" className="hidden sm:inline-flex">
              <Link href="/umrah">{t("nav.bookNow")}</Link>
            </Button>
            <button
              type="button"
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-white hover:bg-white/10 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label={t("nav.menu")}
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen} side="end" title={t("nav.menu")}>
        <div className="navy-pattern flex min-h-full flex-col p-5">
          <div className="mb-6 flex items-center justify-between">
            <Logo variant="dark" height={48} />
            <button type="button" onClick={() => setOpen(false)} className="rounded-md p-2 text-white/80 hover:bg-white/10" aria-label={t("common.close")}>
              <X className="size-5" />
            </button>
          </div>
          <nav className="flex flex-col gap-1" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn("rounded-md px-3 py-3 text-base font-medium", isActive(l.href) ? "bg-white/10 text-white" : "text-white/75 hover:bg-white/5")}
              >
                {t(l.key)}
              </Link>
            ))}
            {compare.length > 0 && (
              <Link href="/compare" className="rounded-md px-3 py-3 text-base font-medium text-white/75 hover:bg-white/5">
                {t("nav.compare", { n: compare.length })}
              </Link>
            )}
          </nav>
          <div className="mt-auto flex flex-col gap-3 pt-8" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            {accountLink}
            <Button asChild variant="sky" size="lg">
              <Link href="/umrah">{t("nav.bookNow")}</Link>
            </Button>
            <LangSwitch className="justify-center" />
          </div>
        </div>
      </Sheet>
    </header>
  );
}
