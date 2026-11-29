"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useForm, useFieldArray, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowRight, BedDouble, CalendarDays, Check, CheckCircle2, ClipboardCheck, Copy, Minus, Package,
  Plus, Send, UserRound, Users, UsersRound, AlertTriangle, Info,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePrefs } from "@/lib/prefs";
import { useCustomerSession } from "@/lib/session";
import { computePackageView, useViewData } from "@/components/site/package-card";
import { usePublicPackages } from "@/components/site/sections";
import { packageReturnDate } from "@/lib/business";
import { CITIES } from "@/lib/seed-content";
import { DEMO_PASSWORD } from "@/lib/seed";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { cn, todayIso } from "@/lib/utils";
import type { Relation, RoomType } from "@/lib/types";

const RELATIONS: Relation[] = ["spouse", "son", "daughter", "father", "mother", "brother", "sister", "relative", "friend"];
const NATIONALITIES = ["EG", "SA", "SD", "JO", "LY", "PS"] as const;
const CAP: Record<RoomType, number> = { double: 2, triple: 3, quad: 4 };

export default function BookPage() {
  return (
    <React.Suspense fallback={null}>
      <Wizard />
    </React.Suspense>
  );
}

function Wizard() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { t, td, tx, fmt, dir } = useI18n();
  const data = useViewData();
  const publicPkgs = usePublicPackages();
  const packages = useData((s) => s.packages);
  const settings = useData((s) => s.settings);
  const createBooking = useData((s) => s.createBooking);
  const setSession = usePrefs((s) => s.setSession);
  const me = useCustomerSession();

  const initialPkg = publicPkgs.find((p) => p.id === id) ?? publicPkgs[0];
  const [step, setStep] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState<{ id: string; ref: string; customerId: string } | null>(null);

  const personBase = {
    nameEn: z.string().trim().min(5, t("validation.minChars", { n: 5 })).regex(/^[A-Za-z .'-]+$/, t("validation.invalid")),
    nameAr: z.string().trim().min(3, t("validation.minChars", { n: 3 })),
    gender: z.enum(["male", "female"]),
    dob: z.string().min(1, t("validation.required")).refine((v) => v < todayIso(), t("validation.datePast")),
    nationality: z.string().min(2),
    passportNo: z.string().trim().regex(/^[A-Za-z0-9]{6,9}$/, t("validation.passport")).or(z.literal("")),
    passportExpiry: z.string(),
    nationalId: z.string().trim(),
  };
  const idRule = (v: { nationality: string; nationalId: string }, ctx: z.RefinementCtx) => {
    if (v.nationality === "EG" && v.nationalId && !/^\d{14}$/.test(v.nationalId)) {
      ctx.addIssue({ code: "custom", path: ["nationalId"], message: t("validation.nationalId") });
    }
  };
  const schema = z.object({
    packageId: z.string().min(1, t("validation.required")),
    date: z.string().min(1, t("validation.required")),
    count: z.number().int().min(1).max(10),
    roomType: z.enum(["double", "triple", "quad"]),
    primary: z
      .object({
        ...personBase,
        passportNo: z.string().trim().regex(/^[A-Za-z0-9]{6,9}$/, t("validation.passport")),
        passportExpiry: z.string().min(1, t("validation.required")).refine((v) => v > todayIso(), t("validation.dateFuture")),
        phone: z.string().trim().regex(/^\+?[\d\s-]{8,16}$/, t("validation.phone")),
        email: z.string().trim().email(t("validation.email")),
        city: z.string().min(1),
        address: z.string().trim().min(5, t("validation.minChars", { n: 5 })),
      })
      .superRefine(idRule),
    others: z.array(z.object({ ...personBase, relation: z.string().min(1), specialNeeds: z.string() }).superRefine(idRule)),
    requests: z.string(),
    agree: z.boolean().refine((v) => v, t("booking.agreeRequired")),
  });
  type Form = z.infer<typeof schema>;

  const form = useForm<Form>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      packageId: initialPkg?.id ?? "",
      date: params.get("date") ?? "",
      count: 2,
      roomType: "double",
      primary: {
        nameEn: me?.nameEn ?? "", nameAr: me?.nameAr ?? "", gender: me?.gender ?? "male", dob: me?.dob ?? "",
        nationality: me?.nationality ?? "EG", passportNo: me?.passportNo ?? "", passportExpiry: me?.passportExpiry ?? "",
        nationalId: me?.nationalId ?? "", phone: me?.phone ?? "", email: me?.email ?? "", city: me?.city ?? "cairo", address: me?.address ?? "",
      },
      others: [],
      requests: "",
      agree: false,
    },
  });
  const { register, watch, setValue, trigger, formState, control, getValues } = form;
  const errors = formState.errors;
  const others = useFieldArray({ control, name: "others" });

  const pkgId = watch("packageId");
  const date = watch("date");
  const count = watch("count");
  const roomType = watch("roomType");
  const pkg = packages.find((p) => p.id === pkgId);
  const view = pkg ? computePackageView(data, pkg) : undefined;
  const dep = view?.upcoming.find((d) => d.date === date);
  const maxCount = Math.min(10, dep?.available ?? 10);

  // Keep the date valid for the selected package
  React.useEffect(() => {
    if (!view) return;
    if (!view.upcoming.some((d) => d.date === date && d.available > 0)) {
      const first = view.upcoming.find((d) => d.available > 0);
      setValue("date", first?.date ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkgId]);

  // Keep the "others" array in sync with the traveler count
  React.useEffect(() => {
    const need = Math.max(0, count - 1);
    const cur = getValues("others").length;
    if (cur < need) {
      for (let i = cur; i < need; i++) {
        others.append({ nameEn: "", nameAr: "", gender: "female", dob: "", nationality: "EG", passportNo: "", passportExpiry: "", nationalId: "", relation: i === 0 ? "spouse" : "son", specialNeeds: "" }, { shouldFocus: false });
      }
    } else if (cur > need) {
      others.remove(Array.from({ length: cur - need }, (_, i) => need + i));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  if (!initialPkg || !pkg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24">
        <EmptyState icon={AlertTriangle} title={t("booking.packageNotBookable")} action={<Button asChild><Link href="/umrah">{t("compare.browse")}</Link></Button>} />
      </div>
    );
  }

  const steps = [
    { key: "package", icon: Package },
    { key: "date", icon: CalendarDays },
    { key: "travelers", icon: Users },
    { key: "room", icon: BedDouble },
    { key: "primary", icon: UserRound },
    { key: "others", icon: UsersRound },
    { key: "review", icon: ClipboardCheck },
    { key: "submit", icon: Send },
  ] as const;

  const stepFields: FieldPath<Form>[][] = [
    ["packageId"],
    ["date"],
    ["count"],
    ["roomType"],
    ["primary"],
    ["others"],
    ["agree"],
  ];

  const price = pkg.prices[roomType];
  const total = price * count;
  const deposit = Math.round((total * settings.depositPercent) / 100);
  const rooms = Math.ceil(count / CAP[roomType]);

  const next = async () => {
    if (step === 1 && (!dep || dep.available < 1)) return;
    const ok = await trigger(stepFields[step]);
    if (!ok) {
      toast.error(t("validation.fixErrors"));
      return;
    }
    // Skip the "others" step when traveling alone
    if (step === 4 && count === 1) setStep(6);
    else setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const back = () => {
    if (step === 6 && count === 1) setStep(4);
    else setStep((s) => Math.max(0, s - 1));
  };

  const submit = form.handleSubmit(async (v) => {
    setSubmitting(true);
    setStep(7);
    await new Promise((r) => setTimeout(r, 900));
    const p = v.primary;
    const res = createBooking({
      customerId: me?.id,
      newCustomer: me
        ? undefined
        : {
            nameAr: p.nameAr, nameEn: p.nameEn, phone: p.phone, email: p.email, nationality: p.nationality, dob: p.dob,
            gender: p.gender, nationalId: p.nationalId, passportNo: p.passportNo.toUpperCase(), passportExpiry: p.passportExpiry,
            address: p.address, city: p.city, type: v.count > 2 ? "family" : "individual", source: "website",
          },
      packageId: v.packageId,
      departureDate: v.date,
      roomType: v.roomType,
      source: me ? "portal" : "website",
      specialRequests: v.requests || undefined,
      travelers: [
        { nameEn: p.nameEn, nameAr: p.nameAr, dob: p.dob, gender: p.gender, nationality: p.nationality, passportNo: p.passportNo.toUpperCase(), passportExpiry: p.passportExpiry, nationalId: p.nationalId, relation: "self", specialNeeds: "" },
        ...v.others.map((o) => ({ ...o, passportNo: o.passportNo.toUpperCase(), relation: o.relation as Relation })),
      ],
    });
    setSubmitting(false);
    if (!res.ok) {
      setStep(1);
      toast.error(res.error === "notEnoughSeats" ? t("booking.errorSeats") : t("common.error"));
      return;
    }
    setDone(res.value);
  });

  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const BackArrow = dir === "rtl" ? ArrowRight : ArrowLeft;

  // ---------------- Success ----------------
  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="animate-slide-up rounded-2xl border border-line bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-ok-bg text-ok">
            <CheckCircle2 className="size-8" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-navy-900">{t("booking.successTitle")}</h1>
          <p className="mt-2 text-ink-soft">{t("booking.successText")}</p>
          <div className="mx-auto mt-6 w-fit rounded-xl border-2 border-dashed border-navy-100 bg-navy-50 px-8 py-4">
            <p className="text-xs text-muted">{t("booking.reference")}</p>
            <p className="mt-1 flex items-center justify-center gap-2 font-mono text-2xl font-bold tracking-wider text-navy-900" dir="ltr">
              {done.ref}
              <button type="button" onClick={() => { navigator.clipboard?.writeText(done.ref); toast.success(t("common.copied")); }} className="cursor-pointer rounded p-1 text-muted hover:bg-white hover:text-ink" aria-label={t("common.copy")}>
                <Copy className="size-4" />
              </button>
            </p>
          </div>
          <div className="mt-8 text-start">
            <p className="mb-3 text-sm font-semibold">{t("booking.nextSteps")}</p>
            <ol className="space-y-2.5 text-sm text-ink-soft">
              {(["next1", "next2", "next3"] as const).map((k, i) => (
                <li key={k} className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">{fmt.number(i + 1)}</span>{t(`booking.${k}`)}</li>
              ))}
            </ol>
          </div>
          <p className="mt-6 flex items-start gap-2 rounded-lg bg-warn-bg p-3 text-start text-xs leading-relaxed text-warn">
            <Info className="mt-0.5 size-4 shrink-0" /> {t("booking.disclaimer")}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
            <Button
              size="lg"
              onClick={() => {
                setSession({ kind: "customer", customerId: done.customerId });
                router.push(`/portal/bookings/${done.id}`);
              }}
            >
              {t("booking.goPortal")}
            </Button>
            <Button asChild variant="outline" size="lg"><Link href="/">{t("booking.backHome")}</Link></Button>
          </div>
          <p className="mt-4 text-xs text-muted">{t("booking.portalHint", { password: DEMO_PASSWORD })}</p>
        </div>
      </div>
    );
  }

  const personFields = (prefix: "primary" | `others.${number}`, isPrimary: boolean) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e: any = prefix === "primary" ? errors.primary : errors.others?.[Number(prefix.split(".")[1])];
    const nat = watch(`${prefix}.nationality` as FieldPath<Form>) as string;
    const reg = (k: string) => register(`${prefix}.${k}` as FieldPath<Form>);
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("booking.fullNameEn")} error={e?.nameEn?.message} required>
          <Input {...reg("nameEn")} dir="ltr" autoComplete={isPrimary ? "name" : "off"} aria-invalid={!!e?.nameEn} />
        </Field>
        <Field label={t("booking.fullNameAr")} error={e?.nameAr?.message} required>
          <Input {...reg("nameAr")} dir="rtl" aria-invalid={!!e?.nameAr} />
        </Field>
        {!isPrimary && (
          <Field label={t("booking.relation")} required>
            <Select {...reg("relation")}>
              {RELATIONS.map((r) => <option key={r} value={r}>{td(`enums.relation.${r}`)}</option>)}
            </Select>
          </Field>
        )}
        <Field label={t("booking.gender")} required>
          <Select {...reg("gender")}>
            <option value="male">{t("enums.gender.male")}</option>
            <option value="female">{t("enums.gender.female")}</option>
          </Select>
        </Field>
        <Field label={t("booking.dob")} error={e?.dob?.message} required>
          <Input type="date" max={todayIso()} {...reg("dob")} aria-invalid={!!e?.dob} />
        </Field>
        <Field label={t("booking.nationality")} required>
          <Select {...reg("nationality")}>
            {NATIONALITIES.map((n) => <option key={n} value={n}>{td(`countries.${n}`)}</option>)}
          </Select>
        </Field>
        <Field label={t("booking.passportNo")} error={e?.passportNo?.message} required={isPrimary}>
          <Input {...reg("passportNo")} dir="ltr" className="uppercase" placeholder="A12345678" aria-invalid={!!e?.passportNo} />
        </Field>
        <Field label={t("booking.passportExpiry")} error={e?.passportExpiry?.message} required={isPrimary}>
          <Input type="date" min={todayIso()} {...reg("passportExpiry")} aria-invalid={!!e?.passportExpiry} />
        </Field>
        {nat === "EG" && (
          <Field label={t("booking.nationalId")} error={e?.nationalId?.message}>
            <Input {...reg("nationalId")} dir="ltr" inputMode="numeric" maxLength={14} aria-invalid={!!e?.nationalId} />
          </Field>
        )}
        {isPrimary ? (
          <>
            <Field label={t("common.phone")} error={e?.phone?.message} required>
              <Input {...reg("phone")} dir="ltr" type="tel" placeholder="+20 1xx xxx xxxx" autoComplete="tel" aria-invalid={!!e?.phone} />
            </Field>
            <Field label={t("common.email")} error={e?.email?.message} required>
              <Input {...reg("email")} dir="ltr" type="email" autoComplete="email" disabled={!!me} aria-invalid={!!e?.email} />
            </Field>
            <Field label={t("booking.city")} required>
              <Select {...reg("city")}>
                {CITIES.map((c) => <option key={c.key} value={c.key}>{c[dir === "rtl" ? "ar" : "en"]}</option>)}
              </Select>
            </Field>
            <Field label={t("booking.address")} error={e?.address?.message} required className="sm:col-span-2">
              <Input {...reg("address")} aria-invalid={!!e?.address} />
            </Field>
          </>
        ) : (
          <Field label={t("booking.specialNeeds")} className="sm:col-span-2">
            <Input {...reg("specialNeeds")} placeholder={t("booking.specialNeedsPh")} />
          </Field>
        )}
      </div>
    );
  };

  const visibleSteps = steps.filter((s) => !(s.key === "others" && count === 1));
  const currentIdx = visibleSteps.findIndex((s) => s.key === steps[step].key);

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-[13px] text-muted">
            <Link href={`/packages/${pkg.id}`} className="hover:underline">{tx(pkg.name)}</Link>
          </p>
          <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">{t("booking.title")}</h1>
          {me && <p className="mt-1 text-sm text-ink-soft">{t("booking.loggedAs", { name: me.nameEn })}</p>}
        </div>

        {/* Stepper */}
        <ol className="scroll-thin mb-8 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-2">
          {visibleSteps.map((s, i) => {
            const state = i < currentIdx ? "done" : i === currentIdx ? "current" : "todo";
            return (
              <li key={s.key} className={cn("flex min-w-fit flex-1 items-center gap-2 rounded-lg px-3 py-2 text-[13px]", state === "current" && "bg-navy-900 text-white", state === "done" && "text-ok", state === "todo" && "text-muted")}>
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", state === "current" ? "bg-sky-brand text-navy-900" : state === "done" ? "bg-ok-bg" : "bg-subtle")}>
                  {state === "done" ? <Check className="size-3.5" /> : fmt.number(i + 1)}
                </span>
                <span className="whitespace-nowrap font-medium">{t(`booking.steps.${s.key}`)}</span>
              </li>
            );
          })}
        </ol>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <form onSubmit={(e) => { e.preventDefault(); if (step === 6) submit(); else next(); }} noValidate className="min-w-0 rounded-xl border border-line bg-white p-6 shadow-card">
            <p className="mb-1 text-xs font-medium text-teal-brand-dark">{t("booking.stepOf", { n: fmt.number(currentIdx + 1), total: fmt.number(visibleSteps.length) })}</p>

            {step === 0 && (
              <div>
                <h2 className="mb-5 text-lg font-semibold">{t("booking.choosePackage")}</h2>
                <div className="grid gap-3">
                  {publicPkgs.map((p) => {
                    const pv = computePackageView(data, p);
                    const disabled = pv.status === "fully_booked";
                    return (
                      <label key={p.id} className={cn("flex cursor-pointer items-center gap-4 rounded-lg border p-3 transition-colors", pkgId === p.id ? "border-navy-900 bg-navy-50 ring-1 ring-navy-900" : "border-line hover:border-line-strong", disabled && "cursor-not-allowed opacity-50")}>
                        <input type="radio" value={p.id} {...register("packageId")} disabled={disabled} className="sr-only" />
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md"><Image src={p.image} alt="" fill sizes="80px" className="object-cover" unoptimized={p.image.startsWith("data:")} /></div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-snug">{tx(p.name)}</p>
                          <p className="text-xs text-muted">{td(`enums.packageCategory.${p.category}`)} · {t("common.days", { n: fmt.number(p.durationDays) })}</p>
                        </div>
                        <div className="text-end">
                          <p className="text-xs text-muted">{t("common.startingFrom")}</p>
                          <p className="font-bold tabular text-navy-900">{fmt.money(pv.from)}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 1 && view && (
              <div>
                <h2 className="mb-5 text-lg font-semibold">{t("booking.chooseDate")}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {view.upcoming.map((d) => {
                    const full = d.available === 0;
                    return (
                      <label key={d.id} className={cn("cursor-pointer rounded-lg border p-4 transition-colors", date === d.date ? "border-navy-900 bg-navy-50 ring-1 ring-navy-900" : "border-line hover:border-line-strong", full && "cursor-not-allowed opacity-50")}>
                        <input type="radio" value={d.date} {...register("date")} disabled={full} className="sr-only" />
                        <p className="font-semibold">{fmt.dateLong(d.date)}</p>
                        <p className="text-xs text-muted">{fmt.hijri(d.date)}</p>
                        <p className="mt-2 text-[13px] text-ink-soft">{t("listing.return")}: {fmt.date(packageReturnDate(pkg, d.date))}</p>
                        <p className={cn("mt-1 text-[13px] font-medium", full ? "text-bad" : d.available <= 5 ? "text-warn" : "text-ok")}>
                          {full ? t("booking.full") : t("common.seatsLeft", { n: fmt.number(d.available) })}
                        </p>
                      </label>
                    );
                  })}
                </div>
                {errors.date && <p className="mt-2 text-xs text-bad">{errors.date.message}</p>}
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="mb-1 text-lg font-semibold">{t("booking.howMany")}</h2>
                <p className="mb-6 text-sm text-muted">{t("booking.howManyHint")}</p>
                <div className="flex items-center gap-4">
                  <Button type="button" variant="outline" size="icon" onClick={() => setValue("count", Math.max(1, count - 1))} disabled={count <= 1} aria-label="-"><Minus /></Button>
                  <span className="w-16 text-center text-4xl font-bold tabular text-navy-900" aria-live="polite">{fmt.number(count)}</span>
                  <Button type="button" variant="outline" size="icon" onClick={() => setValue("count", Math.min(maxCount, count + 1))} disabled={count >= maxCount} aria-label="+"><Plus /></Button>
                </div>
                {dep && dep.available < 10 && <p className="mt-4 text-sm text-warn">{t("booking.seatsOnly", { n: fmt.number(dep.available) })}</p>}
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="mb-5 text-lg font-semibold">{t("booking.chooseRoom")}</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(["double", "triple", "quad"] as RoomType[]).map((r) => (
                    <label key={r} className={cn("cursor-pointer rounded-lg border p-4 transition-colors", roomType === r ? "border-navy-900 bg-navy-50 ring-1 ring-navy-900" : "border-line hover:border-line-strong")}>
                      <input type="radio" value={r} {...register("roomType")} className="sr-only" />
                      <BedDouble className="size-5 text-blue-brand" />
                      <p className="mt-2 font-semibold">{td(`enums.roomType.${r}`)}</p>
                      <p className="text-xs text-muted">{td(`enums.roomTypeHint.${r}`)}</p>
                      <p className="mt-3 font-bold tabular text-navy-900">{fmt.money(pkg.prices[r])}</p>
                      <p className="text-[11px] text-muted">{t("common.perPerson")}</p>
                    </label>
                  ))}
                </div>
                <p className="mt-4 text-sm text-ink-soft">{t("booking.roomsNeeded", { n: fmt.number(rooms) })}</p>
              </div>
            )}

            {step === 4 && (
              <div>
                <h2 className="mb-1 text-lg font-semibold">{t("booking.primaryTitle")}</h2>
                <p className="mb-6 text-sm text-muted">{t("booking.primaryHint")}</p>
                {personFields("primary", true)}
              </div>
            )}

            {step === 5 && (
              <div>
                <h2 className="mb-1 text-lg font-semibold">{t("booking.othersTitle")}</h2>
                <p className="mb-6 text-sm text-muted">{t("booking.othersHint")}</p>
                <div className="space-y-6">
                  {others.fields.map((f, i) => (
                    <fieldset key={f.id} className="rounded-lg border border-line p-4">
                      <legend className="px-2 text-sm font-semibold text-navy-900">{t("booking.travelerN", { n: fmt.number(i + 2) })}</legend>
                      {personFields(`others.${i}`, false)}
                    </fieldset>
                  ))}
                </div>
              </div>
            )}

            {step >= 6 && (
              <div>
                <h2 className="mb-5 text-lg font-semibold">{t("booking.summary")}</h2>
                <dl className="grid gap-4 rounded-lg bg-canvas p-4 text-sm sm:grid-cols-2">
                  <div><dt className="text-xs text-muted">{t("booking.steps.package")}</dt><dd className="font-semibold">{tx(pkg.name)}</dd></div>
                  <div><dt className="text-xs text-muted">{t("booking.steps.date")}</dt><dd className="font-semibold">{date ? `${fmt.date(date)} → ${fmt.date(packageReturnDate(pkg, date))}` : "—"}</dd></div>
                  <div><dt className="text-xs text-muted">{t("booking.steps.room")}</dt><dd className="font-semibold">{td(`enums.roomType.${roomType}`)} · {t("booking.roomsNeeded", { n: fmt.number(rooms) })}</dd></div>
                  <div><dt className="text-xs text-muted">{t("booking.steps.primary")}</dt><dd className="font-semibold">{getValues("primary.nameEn")} · <span dir="ltr">{getValues("primary.phone")}</span></dd></div>
                </dl>
                <div className="mt-4 overflow-hidden rounded-lg border border-line">
                  <table className="w-full text-sm">
                    <tbody>
                      {[getValues("primary"), ...getValues("others")].map((p, i) => (
                        <tr key={i} className="border-b border-line/70 last:border-0">
                          <td className="px-3 py-2 text-muted tabular">{fmt.number(i + 1)}</td>
                          <td className="px-3 py-2 font-medium">{p.nameEn}<span className="block text-xs text-muted">{p.nameAr}</span></td>
                          <td className="px-3 py-2 text-ink-soft">{i === 0 ? t("enums.relation.self") : td(`enums.relation.${(p as { relation: string }).relation}`)}</td>
                          <td className="px-3 py-2 font-mono text-xs" dir="ltr">{p.passportNo?.toUpperCase() || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Field label={t("booking.requests")} className="mt-5">
                  <Textarea rows={3} {...register("requests")} placeholder={t("booking.requestsPh")} />
                </Field>
                <div className="mt-5">
                  <Checkbox checked={watch("agree")} onChange={(v) => setValue("agree", v, { shouldValidate: true })} label={t("booking.agree")} />
                  {errors.agree && <p className="mt-1 text-xs text-bad">{errors.agree.message}</p>}
                </div>
                <p className="mt-5 flex items-start gap-2 rounded-lg bg-info-bg p-3 text-xs leading-relaxed text-info">
                  <Info className="mt-0.5 size-4 shrink-0" /> {t("booking.disclaimer")}
                </p>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
              <Button type="button" variant="ghost" onClick={back} disabled={step === 0 || submitting}>
                <BackArrow /> {t("common.previous")}
              </Button>
              {step < 6 ? (
                <Button type="submit" size="lg" disabled={step === 1 && (!dep || dep.available < 1)}>
                  {t("common.next")} <Arrow />
                </Button>
              ) : (
                <Button type="submit" size="lg" loading={submitting}>
                  {submitting ? t("booking.submitting") : t("booking.submit")}
                </Button>
              )}
            </div>
          </form>

          {/* Summary */}
          <aside className="h-fit rounded-xl border border-line bg-white shadow-card lg:sticky lg:top-36">
            <div className="relative aspect-[16/8] overflow-hidden rounded-t-xl">
              <Image src={pkg.image} alt="" fill sizes="340px" className="object-cover" unoptimized={pkg.image.startsWith("data:")} />
            </div>
            <div className="p-5">
              <p className="font-semibold leading-snug">{tx(pkg.name)}</p>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">{t("booking.steps.date")}</dt><dd className="font-medium">{date ? fmt.date(date) : "—"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">{t("booking.steps.room")}</dt><dd className="font-medium">{td(`enums.roomType.${roomType}`)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">{t("booking.pricePerPerson")}</dt><dd className="font-medium tabular">{fmt.money(price)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">{t("booking.travelersCount")}</dt><dd className="font-medium tabular">× {fmt.number(count)}</dd></div>
              </dl>
              <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
                <span className="text-sm font-semibold">{t("booking.total")}</span>
                <span className="text-2xl font-bold tabular text-navy-900">{fmt.money(total)}</span>
              </div>
              <div className="mt-2 flex justify-between text-[13px] text-ink-soft">
                <span>{t("booking.deposit", { percent: settings.depositPercent })}</span>
                <span className="font-medium tabular">{fmt.money(deposit)}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
