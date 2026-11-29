"use client";
import { useCallback, useMemo } from "react";
import { useData } from "./store";
import { usePrefs } from "./prefs";
import type { Permission } from "./types";
import { DEMO_PASSWORD } from "./seed";

export function useStaff() {
  const session = usePrefs((s) => s.session);
  const employees = useData((s) => s.employees);
  if (session?.kind !== "staff") return undefined;
  return employees.find((e) => e.id === session.employeeId && e.active);
}

export function useCustomerSession() {
  const session = usePrefs((s) => s.session);
  const customers = useData((s) => s.customers);
  if (session?.kind !== "customer") return undefined;
  return customers.find((c) => c.id === session.customerId);
}

export function usePermissions() {
  const staff = useStaff();
  const rolePermissions = useData((s) => s.settings.rolePermissions);
  const role = staff?.role;
  const perms = useMemo(() => (role ? rolePermissions[role] ?? [] : []), [role, rolePermissions]);
  const can = useCallback((p: Permission) => role === "super_admin" || perms.includes(p), [perms, role]);
  return { staff, can, perms };
}

/** Local demo authentication — NOT production security. */
export function demoLogin(email: string, password: string, kind: "staff" | "customer"):
  | { ok: true; redirect: string }
  | { ok: false; error: "invalid" | "disabled" } {
  const e = email.trim().toLowerCase();
  if (password !== DEMO_PASSWORD) return { ok: false, error: "invalid" };
  const data = useData.getState();
  if (kind === "staff") {
    const emp = data.employees.find((x) => x.email.toLowerCase() === e);
    if (!emp || !emp.canLogin) return { ok: false, error: "invalid" };
    if (!emp.active) return { ok: false, error: "disabled" };
    usePrefs.getState().setSession({ kind: "staff", employeeId: emp.id });
    return { ok: true, redirect: "/admin" };
  }
  const c = data.customers.find((x) => x.email.toLowerCase() === e);
  if (!c) return { ok: false, error: "invalid" };
  usePrefs.getState().setSession({ kind: "customer", customerId: c.id });
  return { ok: true, redirect: "/portal" };
}

export function logout() {
  usePrefs.getState().setSession(null);
}
