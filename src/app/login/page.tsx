"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, KeyRound, LockKeyhole, ShieldAlert, UserRound, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { demoLogin } from "@/lib/session";
import { DEMO_CUSTOMER_EMAIL, DEMO_PASSWORD } from "@/lib/seed";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, Input, Segmented } from "@/components/ui/form";
import { Avatar } from "@/components/ui/misc";
import { LangSwitch } from "@/components/lang-switch";
import { PHOTOS } from "@/lib/seed-content";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <Login />
    </React.Suspense>
  );
}

function Login() {
  const { t, td, nm, dir } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const employees = useData((s) => s.employees);
  const customers = useData((s) => s.customers);
  const [kind, setKind] = React.useState<"staff" | "customer">(params.get("as") === "customer" ? "customer" : "staff");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const demoCustomer = customers.find((c) => c.email === DEMO_CUSTOMER_EMAIL);
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;

  const submit = async (e?: React.FormEvent, override?: { email: string; kind: "staff" | "customer" }) => {
    e?.preventDefault();
    setError("");
    setLoading(true);
    await new Promise((r) => setTimeout(r, 450));
    const res = demoLogin(override?.email ?? email, override ? DEMO_PASSWORD : password, override?.kind ?? kind);
    setLoading(false);
    if (!res.ok) {
      setError(res.error === "disabled" ? t("auth.disabled") : t("auth.invalid"));
      return;
    }
    const next = params.get("next");
    router.push(next && next.startsWith(res.redirect) ? next : res.redirect);
  };

  const quick = (em: string, k: "staff" | "customer") => {
    setKind(k);
    setEmail(em);
    setPassword(DEMO_PASSWORD);
    submit(undefined, { email: em, kind: k });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative isolate hidden overflow-hidden bg-navy-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image src={PHOTOS.kaabaDay} alt="" fill priority sizes="50vw" className="-z-10 object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy-900/60 via-navy-900/80 to-navy-900" />
        <Link href="/" className="inline-flex w-fit items-center gap-2 text-sm text-white/70 hover:text-white">
          <Back className="size-4" /> {t("auth.backToSite")}
        </Link>
        <div>
          <Logo variant="dark" height={170} priority />
          <p className="mt-8 max-w-md text-lg leading-relaxed text-white/80">{t("hero.subtitle")}</p>
        </div>
        <p className="flex items-center gap-2 text-xs text-white/50">
          <ShieldAlert className="size-4" /> {t("auth.securityNote")}
        </p>
      </div>

      <div className="flex flex-col bg-canvas">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link href="/" className="lg:hidden">
            <Logo variant="light" height={52} />
          </Link>
          <span className="hidden lg:block" />
          <LangSwitch tone="light" />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
          <div className="w-full max-w-md">
            <h1 className="text-2xl font-bold text-navy-900">{t("auth.welcome")}</h1>
            <p className="mt-1.5 text-sm text-ink-soft">{t("auth.sub")}</p>

            <Segmented
              className="mt-6 w-full [&>button]:flex-1"
              value={kind}
              onChange={(v) => { setKind(v); setError(""); }}
              options={[
                { value: "staff", label: <span className="inline-flex items-center gap-1.5"><Briefcase className="size-3.5" />{t("auth.staff")}</span> },
                { value: "customer", label: <span className="inline-flex items-center gap-1.5"><UserRound className="size-3.5" />{t("auth.customer")}</span> },
              ]}
            />

            <form onSubmit={submit} className="mt-5 space-y-4 rounded-xl border border-line bg-white p-5 shadow-card" noValidate>
              <Field label={t("auth.email")}>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" autoComplete="username" aria-invalid={!!error} required />
              </Field>
              <Field label={t("auth.password")}>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" autoComplete="current-password" aria-invalid={!!error} required />
              </Field>
              {error && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad" role="alert">{error}</p>}
              <Button type="submit" className="w-full" size="lg" loading={loading}>
                <LockKeyhole /> {loading ? t("auth.signingIn") : t("auth.signIn")}
              </Button>
              <button type="button" onClick={() => toast.info(t("common.demoOnly"), { description: t("common.demoOnlyHint") })} className="w-full cursor-pointer text-center text-xs text-muted hover:text-ink">
                {t("auth.forgot")}
              </button>
            </form>

            <div className="mt-6">
              <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink"><KeyRound className="size-4 text-teal-brand" />{t("auth.demoAccounts")}</p>
              <p className="mb-3 text-xs text-muted">{t("auth.demoHint", { password: DEMO_PASSWORD })}</p>
              <div className="grid gap-2">
                {kind === "staff"
                  ? employees.filter((e) => e.canLogin).map((e) => (
                      <button key={e.id} type="button" onClick={() => quick(e.email, "staff")} disabled={loading} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 text-start transition-colors hover:border-blue-brand hover:bg-info-bg/40 disabled:opacity-60")}>
                        <Avatar name={e.nameEn} size={32} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{nm(e)} · <span className="text-muted">{td(`enums.role.${e.role}`)}</span></span>
                          <span className="block truncate text-xs text-muted" dir="ltr">{e.email}</span>
                        </span>
                      </button>
                    ))
                  : demoCustomer && (
                      <>
                        <button type="button" onClick={() => quick(demoCustomer.email, "customer")} disabled={loading} className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 text-start hover:border-blue-brand hover:bg-info-bg/40">
                          <Avatar name={demoCustomer.nameEn} size={32} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">{nm(demoCustomer)} · <span className="text-muted">{t("auth.demoCustomer")}</span></span>
                            <span className="block truncate text-xs text-muted" dir="ltr">{demoCustomer.email}</span>
                          </span>
                        </button>
                        <p className="text-xs text-muted">{t("auth.customerHint", { password: DEMO_PASSWORD })}</p>
                      </>
                    )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
