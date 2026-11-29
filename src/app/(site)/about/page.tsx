"use client";
import Image from "next/image";
import { HeartHandshake, ShieldCheck, Sparkles, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { PageHero } from "@/components/site/page-hero";
import { Avatar } from "@/components/ui/misc";
import { Logo } from "@/components/brand/logo";
import { PHOTOS } from "@/lib/seed-content";

const VALUES = [
  { icon: ShieldCheck, k: "v1" },
  { icon: HeartHandshake, k: "v2" },
  { icon: Sparkles, k: "v3" },
] as const;

export default function AboutPage() {
  const { t, tx, nm } = useI18n();
  const employees = useData((s) => s.employees);
  const leaders = employees.filter((e) => ["super_admin", "manager", "accountant"].includes(e.role) || e.id === "e7");
  return (
    <>
      <PageHero title={t("about.title")} image={PHOTOS.nabawiNight} />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Logo variant="light" height={110} />
            <p className="mt-6 text-[17px] leading-relaxed text-ink-soft">{t("about.intro")}</p>
            <h2 className="mt-8 text-xl font-semibold text-navy-900">{t("about.missionTitle")}</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{t("about.mission")}</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src={PHOTOS.umbrellas} alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
        <h2 className="mb-6 mt-16 text-2xl font-bold text-navy-900">{t("about.valuesTitle")}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {VALUES.map(({ icon: Icon, k }) => (
            <div key={k} className="rounded-xl border border-line p-6">
              <Icon className="size-6 text-teal-brand" />
              <h3 className="mt-4 font-semibold text-navy-900">{t(`about.${k}`)}</h3>
              <p className="mt-1.5 text-sm text-ink-soft">{t(`about.${k}t`)}</p>
            </div>
          ))}
        </div>
        <h2 className="mb-6 mt-16 text-2xl font-bold text-navy-900">{t("about.teamTitle")}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {leaders.map((e) => (
            <div key={e.id} className="flex items-center gap-4 rounded-xl border border-line p-4">
              <Avatar name={e.nameEn} size={48} />
              <div>
                <p className="font-semibold">{nm(e)}</p>
                <p className="text-sm text-muted">{tx(e.title)}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-10 flex items-center gap-2 text-xs text-muted">
          <Info className="size-4" />
          {t("about.demoNote")}
        </p>
      </div>
    </>
  );
}
