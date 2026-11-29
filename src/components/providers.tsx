"use client";
import * as React from "react";
import { DirectionProvider } from "@radix-ui/react-direction";
import { Toaster, toast } from "sonner";
import { useData, setStorageErrorHandler } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { translate } from "@/lib/i18n";
import { TooltipProvider } from "./ui/misc";
import { Logo } from "./brand/logo";

const subscribeHydration = (cb: () => void) => {
  const u1 = useData.persist.onFinishHydration(cb);
  const u2 = usePrefs.persist.onFinishHydration(cb);
  return () => {
    u1();
    u2();
  };
};
const hydratedSnapshot = () => useData.persist.hasHydrated() && usePrefs.persist.hasHydrated();

/** True once both persisted stores have loaded from localStorage (always false on the server) */
function useHydrated() {
  return React.useSyncExternalStore(subscribeHydration, hydratedSnapshot, () => false);
}

export function Splash() {
  return (
    <div className="navy-pattern fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6">
      <Logo variant="dark" height={120} priority />
      <div className="h-0.5 w-40 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-1/3 animate-[splash_1.1s_ease-in-out_infinite] rounded-full bg-sky-brand" />
      </div>
      <style>{`@keyframes splash{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}`}</style>
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const ready = useData((s) => s.ready);
  const ensureSeeded = useData((s) => s.ensureSeeded);
  const locale = usePrefs((s) => s.locale);
  const dir = locale === "ar" ? "rtl" : "ltr";

  React.useEffect(() => {
    if (hydrated) ensureSeeded();
  }, [hydrated, ensureSeeded]);

  React.useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  React.useEffect(() => {
    setStorageErrorHandler(() => toast.error(translate(usePrefs.getState().locale, "errors.storageFull")));
  }, []);

  return (
    <DirectionProvider dir={dir}>
      <TooltipProvider>
        {hydrated && ready ? children : <Splash />}
        <Toaster
          position={dir === "rtl" ? "bottom-left" : "bottom-right"}
          dir={dir}
          richColors
          closeButton
          toastOptions={{ style: { fontFamily: "var(--font-sans)" } }}
        />
      </TooltipProvider>
    </DirectionProvider>
  );
}
