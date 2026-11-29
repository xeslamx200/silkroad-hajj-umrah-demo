"use client";
import { useI18n } from "@/lib/i18n";
import { PageHero } from "@/components/site/page-hero";
import { ContactBlock, FaqList } from "@/components/site/sections";
import { PHOTOS } from "@/lib/seed-content";

export default function ContactPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHero title={t("home.contactTitle")} subtitle={t("home.contactSub")} image={PHOTOS.madinahAerial} />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <ContactBlock />
        <h2 className="mb-6 mt-16 text-2xl font-bold text-navy-900">{t("home.faqTitle")}</h2>
        <FaqList />
      </div>
    </>
  );
}
