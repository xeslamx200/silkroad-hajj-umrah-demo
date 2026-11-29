"use client";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";
import { notificationText } from "@/components/admin/common";
import { NOTIF_ICON } from "@/components/admin/notif-meta";
import { cn } from "@/lib/utils";

export default function PortalNotifications() {
  const i18n = useI18n();
  const { t, fmt } = i18n;
  const router = useRouter();
  const me = useCustomerSession()!;
  const list = useData((s) => s.notifications).filter((n) => n.audience === "customer" && n.customerId === me.id);
  const markRead = useData((s) => s.markRead);
  const markAllRead = useData((s) => s.markAllRead);
  const unread = list.filter((n) => !n.read).length;
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">{t("portal.notificationsTitle")}</h1>
        {unread > 0 && <Button variant="outline" onClick={() => markAllRead("customer", me.id)}><CheckCheck /> {t("shell.markAllRead")}</Button>}
      </div>
      <Card>
        {list.length === 0 ? <EmptyState icon={Bell} title={t("shell.noNotifications")} /> : (
          <ul className="divide-y divide-line">
            {list.map((n) => {
              const m = NOTIF_ICON[n.type];
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => { markRead(n.id); if (n.link) router.push(n.link); }} className={cn("flex w-full cursor-pointer items-center gap-3 px-5 py-3.5 text-start hover:bg-canvas/60", !n.read && "bg-info-bg/30")}>
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", m.cls)}><m.icon className="size-4" /></span>
                    <span className="min-w-0 flex-1"><span className={cn("block text-sm", !n.read && "font-semibold")}>{notificationText(n, i18n)}</span><span className="block text-xs text-muted">{fmt.dateTime(n.at)}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
