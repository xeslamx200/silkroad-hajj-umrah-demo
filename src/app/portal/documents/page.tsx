"use client";
import { FileText } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/misc";
import { BookingStatusBadge } from "@/components/status";
import { TravelerDocuments } from "@/components/portal/parts";

export default function PortalDocuments() {
  const { t, tx, fmt } = useI18n();
  const me = useCustomerSession()!;
  const state = useData();
  const bookings = state.bookings
    .filter((b) => b.customerId === me.id && b.status !== "cancelled")
    .sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed") || a.departureDate.localeCompare(b.departureDate));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">{t("portal.documentsTitle")}</h1>
        <p className="mt-1 text-sm text-muted">{t("portal.documentsHint")}</p>
      </div>
      {bookings.length === 0 ? <Card><EmptyState icon={FileText} title={t("portal.noBookings")} /></Card> : bookings.map((b) => (
        <Card key={b.id}>
          <CardHeader
            title={tx(state.packages.find((p) => p.id === b.packageId)?.name)}
            description={<span><span className="font-mono" dir="ltr">{b.ref}</span> · {fmt.date(b.departureDate)}</span>}
            action={<BookingStatusBadge status={b.status} />}
          />
          <CardBody className="bg-canvas/50"><TravelerDocuments bookingId={b.id} /></CardBody>
        </Card>
      ))}
    </div>
  );
}
