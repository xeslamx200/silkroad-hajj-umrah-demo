"use client";
import * as React from "react";
import { toast } from "sonner";
import { Check, KeyRound, Lock, Pencil, Plus, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { PERMISSION_GROUPS, ROLES } from "@/lib/permissions";
import { todayIso, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Tabs, TabPanel } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PageHeader, PersonCell, RequirePerm } from "@/components/admin/common";
import type { Employee, Permission, Role } from "@/lib/types";

export default function EmployeesPage() {
  return (
    <RequirePerm perm="employees.view">
      <Employees />
    </RequirePerm>
  );
}

function Employees() {
  const { t, td, tx, nm, fmt } = useI18n();
  const state = useData();
  const togglePermission = useData((s) => s.togglePermission);
  const resetPermissions = useData((s) => s.resetPermissions);
  const { can } = usePermissions();
  const [tab, setTab] = React.useState("team");
  const [edit, setEdit] = React.useState<Employee | null | undefined>(undefined);
  const manage = can("employees.manage");

  const columns: Column<Employee>[] = [
    { key: "name", header: t("common.name"), sortValue: (e) => nm(e), cell: (e) => <PersonCell name={nm(e)} sub={<span dir="ltr">{e.email}</span>} /> },
    { key: "role", header: t("employees.role"), sortValue: (e) => ROLES.indexOf(e.role), cell: (e) => <Badge tone={e.role === "super_admin" ? "navy" : e.role === "manager" ? "info" : "neutral"}>{td(`enums.role.${e.role}`)}</Badge> },
    { key: "title", header: t("employees.jobTitle"), cell: (e) => <span className="text-[13px]">{tx(e.title)}</span> },
    { key: "phone", header: t("common.phone"), cell: (e) => <span className="text-[13px]" dir="ltr">{e.phone}</span> },
    { key: "assigned", header: t("employees.assignedBookings"), align: "center", sortValue: (e) => state.bookings.filter((b) => b.assignedTo === e.id).length, cell: (e) => fmt.number(state.bookings.filter((b) => b.assignedTo === e.id).length) },
    { key: "login", header: t("employees.canLogin"), align: "center", cell: (e) => (e.canLogin ? <KeyRound className="mx-auto size-4 text-ok" /> : <span className="text-muted">—</span>) },
    { key: "status", header: t("common.status"), cell: (e) => <Badge tone={e.active ? "ok" : "neutral"} dot>{e.active ? t("common.active") : t("common.inactive")}</Badge> },
    { key: "joined", header: t("employees.joined"), sortValue: (e) => e.joinedAt, cell: (e) => <span className="text-[13px] text-ink-soft">{fmt.date(e.joinedAt)}</span> },
    ...(manage ? [{ key: "act", header: "", cell: (e: Employee) => <Button variant="ghost" size="icon-sm" onClick={() => setEdit(e)} aria-label={t("common.edit")}><Pencil /></Button> }] : []),
  ];

  const permLabel = (p: Permission) => {
    const action = p.split(".")[1];
    return action === "view" ? t("employees.perm.view") : action === "cancel" ? t("employees.perm.cancel") : action === "review" ? t("employees.perm.review") : t("employees.perm.manage");
  };

  return (
    <>
      <PageHeader title={t("employees.title")} description={t("employees.sub")} actions={manage && tab === "team" && <Button onClick={() => setEdit(null)}><Plus /> {t("employees.new")}</Button>} />
      <Tabs value={tab} onValueChange={setTab} tabs={[{ value: "team", label: t("employees.team"), count: state.employees.length }, { value: "matrix", label: t("employees.matrix") }]}>
        <TabPanel value="team">
          <DataTable rows={state.employees} columns={columns} getRowId={(e) => e.id} searchText={(e) => `${e.nameEn} ${e.nameAr} ${e.email}`} initialSort={{ key: "role", dir: "asc" }} />
        </TabPanel>
        <TabPanel value="matrix">
          <Card>
            <CardHeader title={t("employees.matrix")} description={t("employees.matrixHint")} action={manage && <Button size="sm" variant="outline" onClick={() => { resetPermissions(); toast.success(t("employees.permUpdated")); }}><RotateCcw /> {t("employees.resetDefaults")}</Button>} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/70 text-xs">
                    <th className="sticky start-0 bg-canvas px-5 py-3 text-start font-semibold text-muted">{t("activity.module")}</th>
                    {ROLES.map((r) => <th key={r} className="px-3 py-3 text-center font-semibold text-ink">{td(`enums.role.${r}`)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_GROUPS.map((g) => g.perms.map((p, i) => (
                    <tr key={p} className={cn("border-b border-line/60", i === g.perms.length - 1 && "border-line")}>
                      <td className="sticky start-0 bg-white px-5 py-2">
                        {i === 0 && <span className="me-2 font-medium text-ink">{td(`modules.${g.module}`)}</span>}
                        <span className={cn("text-xs text-muted", i === 0 ? "" : "ms-4")}>· {permLabel(p)}</span>
                      </td>
                      {ROLES.map((r: Role) => {
                        const on = r === "super_admin" || state.settings.rolePermissions[r].includes(p);
                        const locked = r === "super_admin" || !manage;
                        return (
                          <td key={r} className="px-3 py-2 text-center">
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => { togglePermission(r, p); toast.success(t("employees.permUpdated")); }}
                              className={cn("inline-flex size-6 items-center justify-center rounded border transition-colors", on ? "border-navy-900 bg-navy-900 text-white" : "border-line-strong bg-white text-transparent hover:border-navy-600", locked ? "cursor-not-allowed opacity-70" : "cursor-pointer")}
                              aria-pressed={on}
                              aria-label={`${td(`enums.role.${r}`)} ${p}`}
                            >
                              {r === "super_admin" ? <Lock className="size-3" /> : <Check className="size-3.5" strokeWidth={3} />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabPanel>
      </Tabs>
      <EmployeeDialog employee={edit} onClose={() => setEdit(undefined)} />
    </>
  );
}

function EmployeeDialog(props: { employee: Employee | null | undefined; onClose: () => void }) {
  return props.employee !== undefined ? <EmployeeDialogBody key={props.employee?.id ?? "new"} {...props} /> : null;
}

function EmployeeDialogBody({ employee, onClose }: { employee: Employee | null | undefined; onClose: () => void }) {
  const { t, td } = useI18n();
  const saveEmployee = useData((s) => s.saveEmployee);
  const { staff } = usePermissions();
  const blank: Omit<Employee, "id"> = { nameAr: "", nameEn: "", email: "", phone: "", role: "sales", title: { ar: "", en: "" }, active: true, joinedAt: todayIso(), canLogin: false };
  const [e, setE] = React.useState(() => (employee ? { ...employee } : blank));
  const [err, setErr] = React.useState("");
  const self = employee?.id === staff?.id;
  return (
    <Dialog
      open={employee !== undefined}
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={employee ? t("employees.edit") : t("employees.new")}
      footer={<><Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button><Button onClick={() => {
        if (e.nameEn.trim().length < 3 || e.nameAr.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(e.email)) { setErr(t("validation.fixErrors")); return; }
        if (self && !e.active) { setErr(t("employees.cantDeactivateSelf")); return; }
        const r = saveEmployee(e, employee?.id);
        if (!r.ok) { setErr(t("employees.emailExists")); return; }
        toast.success(t("employees.saved"));
        onClose();
      }}>{t("common.save")}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("common.nameAr")} required><Input dir="rtl" value={e.nameAr} onChange={(x) => setE({ ...e, nameAr: x.target.value })} /></Field>
        <Field label={t("common.nameEn")} required><Input dir="ltr" value={e.nameEn} onChange={(x) => setE({ ...e, nameEn: x.target.value })} /></Field>
        <Field label={t("common.email")} required><Input dir="ltr" type="email" value={e.email} onChange={(x) => setE({ ...e, email: x.target.value })} /></Field>
        <Field label={t("common.phone")}><Input dir="ltr" value={e.phone} onChange={(x) => setE({ ...e, phone: x.target.value })} /></Field>
        <Field label={t("employees.role")} required>
          <Select value={e.role} onChange={(x) => setE({ ...e, role: x.target.value as Role })} disabled={self}>{ROLES.map((r) => <option key={r} value={r}>{td(`enums.role.${r}`)}</option>)}</Select>
        </Field>
        <Field label={t("employees.joined")}><Input type="date" value={e.joinedAt} onChange={(x) => setE({ ...e, joinedAt: x.target.value })} /></Field>
        <Field label={t("employees.jobTitleAr")}><Input dir="rtl" value={e.title.ar} onChange={(x) => setE({ ...e, title: { ...e.title, ar: x.target.value } })} /></Field>
        <Field label={t("employees.jobTitleEn")}><Input dir="ltr" value={e.title.en} onChange={(x) => setE({ ...e, title: { ...e.title, en: x.target.value } })} /></Field>
        <div className="space-y-3 sm:col-span-2">
          <Switch checked={e.active} onCheckedChange={(v) => setE({ ...e, active: v })} label={t("common.active")} />
          <Switch checked={e.canLogin} onCheckedChange={(v) => setE({ ...e, canLogin: v })} label={t("employees.canLogin")} />
        </div>
        {err && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad sm:col-span-2">{err}</p>}
      </div>
    </Dialog>
  );
}
