"use client";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export function PageHero({ title, subtitle, image }: { title: string; subtitle?: string; image: string }) {
  const { t } = useI18n();
  return (
    <section className="relative isolate overflow-hidden bg-navy-900">
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-900 via-navy-900/60 to-navy-900/30" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
        <p className="text-[13px] font-medium text-sky-brand">
          <Link href="/" className="hover:underline">{t("nav.home")}</Link> / {title}
        </p>
        <h1 className="mt-3 text-3xl font-bold text-white md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-white/75">{subtitle}</p>}
      </div>
    </section>
  );
}
