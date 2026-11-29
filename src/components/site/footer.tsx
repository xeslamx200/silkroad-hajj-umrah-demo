"use client";
import Link from "next/link";
import { Mail, MapPin, Phone, FlaskConical, MessageCircle } from "lucide-react";
import { Logo } from "../brand/logo";
import { SocialLinks } from "./social";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";

export function SiteFooter() {
  const { t, tx } = useI18n();
  const settings = useData((s) => s.settings);
  const year = new Date().getFullYear();
  return (
    <footer className="navy-pattern text-white/70 no-print">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo variant="dark" height={84} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{t("footer.about")}</p>
          <SocialLinks className="mt-6" />
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold text-white">{t("footer.quickLinks")}</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link className="hover:text-sky-brand" href="/about">{t("nav.about")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/services">{t("nav.services")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/contact">{t("nav.contact")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/login">{t("nav.login")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/credits">{t("footer.credits")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold text-white">{t("footer.packages")}</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link className="hover:text-sky-brand" href="/umrah">{t("nav.umrah")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/umrah?category=ramadan_umrah">{t("enums.packageCategory.ramadan_umrah")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/hajj">{t("nav.hajj")}</Link></li>
            <li><Link className="hover:text-sky-brand" href="/compare">{t("compare.title")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold text-white">{t("footer.contact")}</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-sky-brand" />{tx(settings.companyAddress)}</li>
            <li className="flex items-center gap-2.5"><Phone className="size-4 shrink-0 text-sky-brand" /><span dir="ltr">{settings.companyPhone}</span></li>
            <li className="flex items-center gap-2.5"><MessageCircle className="size-4 shrink-0 text-sky-brand" /><span dir="ltr">{settings.companyWhatsapp}</span></li>
            <li className="flex items-center gap-2.5"><Mail className="size-4 shrink-0 text-sky-brand" />{settings.companyEmail}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs sm:flex-row sm:px-6">
          <span>{t("footer.rights", { year })}</span>
          <span className="inline-flex items-center gap-1.5 text-orange-brand/90">
            <FlaskConical className="size-3.5" /> {t("footer.demoNotice")}
          </span>
        </div>
      </div>
    </footer>
  );
}
