"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { PackageEditor } from "@/components/admin/package-editor";
import { RequirePerm } from "@/components/admin/common";
import { EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useData } from "@/lib/store";
import { useI18n } from "@/lib/i18n";

export default function EditPackagePage() {
  const { id } = useParams<{ id: string }>();
  const exists = useData((s) => s.packages.some((p) => p.id === id));
  const { t } = useI18n();
  return (
    <RequirePerm perm="packages.manage">
      {exists ? (
        <PackageEditor key={id} id={id} />
      ) : (
        <EmptyState icon={AlertTriangle} title={t("common.notFound")} action={<Button asChild variant="outline"><Link href="/admin/packages">{t("common.goBack")}</Link></Button>} />
      )}
    </RequirePerm>
  );
}
