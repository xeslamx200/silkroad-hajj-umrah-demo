"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, CheckCheck } from "lucide-react";
import { NOTIF_ICON } from "@/components/admin/notif-meta";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Select, Segmented } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/misc";
import { PageHeader, notificationText } from "@/components/admin/common";
import type { NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";


export default function NotificationsPage() {
  const i18n = useI18n();
  const { t, td, fmt } = i18n;
  const router = useRouter();
  const all = useData((s) => s.notifications);
  const markRead = useData((s) => s.markRead);
  const markAllRead = useData((s) => s.markAllRead);
  const [filter, setFilter] = React.useState<"all" | "unread">("all");
  const [type, setType] = React.useState<NotificationType | "">("");
  const list = all.filter((n) => n.audience === "staff" && (filter === "all" || !n.read) && (!type || n.type === type));
  const unread = all.filter((n) => n.audience === "staff" && !n.read).length;

  return (
    <>
      <PageHeader
        title={t("notificationsPage.title")}
        description={t("notificationsPage.sub")}
        actions={unread > 0 && <Button variant="outline" onClick={() => markAllRead("staff")}><CheckCheck /> {t("shell.markAllRead")}</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: t("common.all") }, { value: "unread", label: `${t("notificationsPage.unread")} (${fmt.number(unread)})` }]} />
        <Select value={type} onChange={(e) => setType(e.target.value as NotificationType | "")} className="w-52">
          <option value="">{t("notificationsPage.allTypes")}</option>
          {(Object.keys(NOTIF_ICON) as NotificationType[]).map((k) => <option key={k} value={k}>{td(`notificationsPage.types.${k}`)}</option>)}
        </Select>
      </div>
      <Card>
        {list.length === 0 ? <EmptyState icon={Bell} title={t("shell.noNotifications")} /> : (
          <ul className="divide-y divide-line">
            {list.map((n) => {
              const m = NOTIF_ICON[n.type];
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => { markRead(n.id); if (n.link) router.push(n.link); }}
                    className={cn("flex w-full cursor-pointer items-start gap-3 px-5 py-3.5 text-start hover:bg-canvas/70", !n.read && "bg-info-bg/30")}
                  >
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", m.cls)}><m.icon className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm", !n.read && "font-semibold")}>{notificationText(n, i18n)}</span>
                      <span className="mt-0.5 block text-xs text-muted">{td(`notificationsPage.types.${n.type}`)} · {fmt.dateTime(n.at)}</span>
                    </span>
                    {!n.read && <BellRing className="mt-1 size-4 shrink-0 text-blue-brand" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
