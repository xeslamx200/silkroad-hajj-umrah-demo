"use client";
import * as React from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { downloadCsv } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Badge } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, PersonCell, RequirePerm, useActorName } from "@/components/admin/common";
import type { ActivityLog } from "@/lib/types";

export default function ActivityPage() {
  return (
    <RequirePerm perm="activity.view">
      <Activity />
    </RequirePerm>
  );
}

function Activity() {
  const { t, td, fmt } = useI18n();
  const activity = useData((s) => s.activity);
  const employees = useData((s) => s.employees);
  const actor = useActorName();
  const [user, setUser] = React.useState("");
  const [mod, setMod] = React.useState("");
  const modules = [...new Set(activity.map((a) => a.module))];
  const rows = activity.filter((a) => (!user || (user === "customers" ? a.actor.startsWith("customer:") : a.actor === user)) && (!mod || a.module === mod));

  const columns: Column<ActivityLog>[] = [
    { key: "when", header: t("activity.when"), sortValue: (a) => a.at, cell: (a) => <div className="whitespace-nowrap text-[13px]">{fmt.dateTime(a.at)}<p className="text-xs text-muted">{fmt.relative(a.at)}</p></div> },
    { key: "user", header: t("activity.user"), sortValue: (a) => actor(a.actor), cell: (a) => <PersonCell name={actor(a.actor)} /> },
    { key: "action", header: t("activity.action"), sortValue: (a) => a.action, cell: (a) => <span className="text-[13px] font-medium">{td(`activity.actions.${a.action}`)}</span> },
    { key: "module", header: t("activity.module"), sortValue: (a) => a.module, cell: (a) => <Badge tone="neutral">{td(`modules.${a.module}`)}</Badge> },
    { key: "record", header: t("activity.record"), cell: (a) => a.link ? <Link href={a.link} className="font-mono text-xs text-blue-brand hover:underline" dir="ltr">{a.recordRef}</Link> : <span className="font-mono text-xs" dir="ltr">{a.recordRef}</span> },
  ];

  return (
    <>
      <PageHeader
        title={t("activity.title")}
        description={t("activity.sub")}
        actions={<Button variant="outline" onClick={() => downloadCsv(`silkroad-activity-${new Date().toISOString().slice(0, 10)}.csv`, [[t("activity.when"), t("activity.user"), t("activity.action"), t("activity.module"), t("activity.record")], ...rows.map((a) => [a.at, actor(a.actor), td(`activity.actions.${a.action}`), td(`modules.${a.module}`), a.recordRef])])}><Download /> {t("common.exportCsv")}</Button>}
      />
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(a) => a.id}
        searchText={(a) => `${a.recordRef} ${actor(a.actor)} ${td(`activity.actions.${a.action}`)}`}
        initialSort={{ key: "when", dir: "desc" }}
        pageSize={25}
        dense
        toolbar={
          <>
            <Select value={user} onChange={(e) => setUser(e.target.value)} className="w-48">
              <option value="">{t("activity.allUsers")}</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{actor(e.id)}</option>)}
              <option value="customers">{t("modules.customers")}</option>
              <option value="system">{t("activity.system")}</option>
            </Select>
            <Select value={mod} onChange={(e) => setMod(e.target.value)} className="w-44">
              <option value="">{t("activity.allModules")}</option>
              {modules.map((m) => <option key={m} value={m}>{td(`modules.${m}`)}</option>)}
            </Select>
          </>
        }
      />
    </>
  );
}
