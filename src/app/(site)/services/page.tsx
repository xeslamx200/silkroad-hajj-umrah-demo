"use client";
import Link from "next/link";
import { BusFront, Hotel, MapPinned, Plane, Stamp, UsersRound, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { PageHero } from "@/components/site/page-hero";
import { Button } from "@/components/ui/button";
import { PHOTOS } from "@/lib/seed-content";

const ITEMS = [
  { icon: Stamp, k: "visa", inc: ["visa", "insurance"] },
  { icon: Plane, k: "flights", inc: ["flights", "lounge"] },
  { icon: Hotel, k: "hotels", inc: ["hotels", "halfBoard", "fullBoard"] },
  { icon: BusFront, k: "transport", inc: ["transport", "privateTransport"] },
  { icon: MapPinned, k: "ziyarat", inc: ["ziyarat", "guide"] },
  { icon: UsersRound, k: "groups", inc: ["supervisor", "mashaer", "vipTents"] },
] as const;

export default function ServicesPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHero title={t("servicesPage.title")} subtitle={t("servicesPage.sub")} image={PHOTOS.clockTower} />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map(({ icon: Icon, k, inc }) => (
          <div key={k} className="rounded-xl border border-line bg-white p-6 shadow-card">
            <div className="flex size-12 items-center justify-center rounded-lg bg-navy-900 text-sky-brand">
              <Icon className="size-5" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-navy-900">{t(`home.services.${k}`)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t(`home.services.${k}Text`)}</p>
            <ul className="mt-4 space-y-2 border-t border-line pt-4">
              {inc.map((s) => (
                <li key={s} className="flex items-center gap-2 text-sm text-ink-soft">
                  <Check className="size-4 text-ok" />
                  {t(`services.${s}`)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mb-20 flex max-w-7xl flex-wrap justify-center gap-3 px-4">
        <Button asChild size="lg">
          <Link href="/umrah">{t("hero.ctaUmrah")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/hajj">{t("hero.ctaHajj")}</Link>
        </Button>
      </div>
    </>
  );
}
