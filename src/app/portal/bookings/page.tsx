"use client";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { bookingMoney, packageReturnDate } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Progress } from "@/components/ui/misc";
import { BookingStatusBadge } from "@/components/status";

export default function PortalBookings() {
  const { t, tx, fmt } = useI18n();
  const me = useCustomerSession()!;
  const state = useData();
  const bookings = state.bookings.filter((b) => b.customerId === me.id).sort((a, b) => b.departureDate.localeCompare(a.departureDate));
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-navy-900">{t("portal.bookingsTitle")}</h1>
      {bookings.length === 0 ? (
        <Card><EmptyState title={t("portal.noBookings")} action={<Button asChild><Link href="/umrah">{t("portal.browse")}</Link></Button>} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((b) => {
            const p = state.packages.find((x) => x.id === b.packageId)!;
            const m = bookingMoney(state, b);
            return (
              <Link key={b.id} href={`/portal/bookings/${b.id}`} className="group overflow-hidden rounded-xl border border-line bg-white shadow-card transition-shadow hover:shadow-pop">
                <div className="relative h-32">
                  <Image src={p.image} alt="" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" unoptimized={p.image.startsWith("data:")} />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-900/80 to-transparent" />
                  <div className="absolute bottom-3 start-4 end-4 flex items-end justify-between gap-3">
                    <p className="font-semibold text-white">{tx(p.name)}</p>
                    <BookingStatusBadge status={b.status} />
                  </div>
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-ink-soft">
                    <span className="font-mono text-xs font-semibold text-navy-900" dir="ltr">{b.ref}</span>
                    <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{fmt.date(b.departureDate)} → {fmt.date(packageReturnDate(p, b.departureDate))}</span>
                    <span className="flex items-center gap-1.5"><Users className="size-3.5" />{fmt.number(m.travelers)}</span>
                  </div>
                  {b.status !== "cancelled" && (
                    <>
                      <Progress value={m.gross ? (m.paid / m.gross) * 100 : 0} tone="ok" />
                      <div className="flex justify-between text-xs"><span className="text-ok">{t("portal.paid")}: {fmt.money(m.paid)}</span><span className={m.remaining ? "font-semibold text-bad" : "text-muted"}>{t("portal.outstanding")}: {fmt.money(m.remaining)}</span></div>
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
