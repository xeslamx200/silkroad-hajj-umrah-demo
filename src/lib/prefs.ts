"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Locale, Session } from "./types";

interface PrefsState {
  locale: Locale;
  session: Session | null;
  sidebarCollapsed: boolean;
  compare: string[]; // package ids (max 3)
  setLocale: (l: Locale) => void;
  setSession: (s: Session | null) => void;
  toggleSidebar: () => void;
  toggleCompare: (id: string) => "added" | "removed" | "full";
  clearCompare: () => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set, get) => ({
      locale: "ar",
      session: null,
      sidebarCollapsed: false,
      compare: [],
      setLocale: (locale) => set({ locale }),
      setSession: (session) => set({ session }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleCompare: (id) => {
        const cur = get().compare;
        if (cur.includes(id)) {
          set({ compare: cur.filter((x) => x !== id) });
          return "removed";
        }
        if (cur.length >= 3) return "full";
        set({ compare: [...cur, id] });
        return "added";
      },
      clearCompare: () => set({ compare: [] }),
    }),
    { name: "silkroad-demo-prefs", storage: createJSONStorage(() => localStorage) }
  )
);

/** Current actor id for audit trails */
export function currentActor(): string {
  const s = usePrefs.getState().session;
  if (!s) return "system";
  return s.kind === "staff" ? s.employeeId : `customer:${s.customerId}`;
}
