"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { todayIso } from "@/lib/utils";
import { CITIES } from "@/lib/seed-content";
import { Dialog } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Field, Input, Select } from "../../ui/form";
import type { Customer, CustomerType } from "@/lib/types";

export function CustomerDialog({ open, onOpenChange, customer, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; customer?: Customer; onSaved?: (id: string) => void }) {
  const { t, td, nm, dir } = useI18n();
  const saveCustomer = useData((s) => s.saveCustomer);
  const employees = useData((s) => s.employees);
  const schema = z
    .object({
      nameEn: z.string().trim().min(3, t("validation.minChars", { n: 3 })),
      nameAr: z.string().trim().min(2, t("validation.minChars", { n: 2 })),
      phone: z.string().trim().regex(/^\+?[\d\s-]{8,16}$/, t("validation.phone")),
      email: z.string().trim().email(t("validation.email")).or(z.literal("")),
      nationality: z.string(),
      dob: z.string().refine((v) => !v || v < todayIso(), t("validation.datePast")),
      gender: z.enum(["male", "female"]),
      nationalId: z.string().trim(),
      passportNo: z.string().trim().regex(/^[A-Za-z0-9]{6,9}$/, t("validation.passport")).or(z.literal("")),
      passportExpiry: z.string(),
      city: z.string(),
      address: z.string(),
      type: z.enum(["individual", "family", "corporate", "vip"]),
      source: z.enum(["website", "office", "phone", "referral", "social"]),
      assignedTo: z.string(),
    })
    .superRefine((v, ctx) => {
      if (v.nationality === "EG" && v.nationalId && !/^\d{14}$/.test(v.nationalId)) ctx.addIssue({ code: "custom", path: ["nationalId"], message: t("validation.nationalId") });
    });
  type F = z.infer<typeof schema>;
  const empty: F = { nameEn: "", nameAr: "", phone: "", email: "", nationality: "EG", dob: "", gender: "male", nationalId: "", passportNo: "", passportExpiry: "", city: "cairo", address: "", type: "individual", source: "office", assignedTo: "" };
  const { register, handleSubmit, reset, formState, setError } = useForm<F>({ resolver: zodResolver(schema), defaultValues: empty });
  const e = formState.errors;

  React.useEffect(() => {
    if (open) reset(customer ? { ...empty, ...customer, assignedTo: customer.assignedTo ?? "", source: customer.source } : empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer]);

  const onSubmit = (v: F) => {
    const res = saveCustomer({ ...v, passportNo: v.passportNo.toUpperCase(), assignedTo: v.assignedTo || undefined, type: v.type as CustomerType }, customer?.id);
    if (!res.ok) {
      setError("email", { message: t("customers.emailExists") });
      return;
    }
    toast.success(customer ? t("customers.saved") : t("customers.created"));
    onSaved?.(res.value);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={customer ? t("customers.edit") : t("customers.new")}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button><Button onClick={handleSubmit(onSubmit)}>{t("common.save")}</Button></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label={t("common.nameEn")} error={e.nameEn?.message} required><Input dir="ltr" {...register("nameEn")} aria-invalid={!!e.nameEn} /></Field>
        <Field label={t("common.nameAr")} error={e.nameAr?.message} required><Input dir="rtl" {...register("nameAr")} aria-invalid={!!e.nameAr} /></Field>
        <Field label={t("common.phone")} error={e.phone?.message} required><Input dir="ltr" type="tel" {...register("phone")} aria-invalid={!!e.phone} /></Field>
        <Field label={t("common.email")} error={e.email?.message}><Input dir="ltr" type="email" {...register("email")} aria-invalid={!!e.email} /></Field>
        <Field label={t("customers.nationality")}><Select {...register("nationality")}>{["EG", "SA", "SD", "JO", "LY", "PS"].map((n) => <option key={n} value={n}>{td(`countries.${n}`)}</option>)}</Select></Field>
        <Field label={t("customers.gender")}><Select {...register("gender")}><option value="male">{t("enums.gender.male")}</option><option value="female">{t("enums.gender.female")}</option></Select></Field>
        <Field label={t("customers.dob")} error={e.dob?.message}><Input type="date" max={todayIso()} {...register("dob")} /></Field>
        <Field label={t("customers.nationalId")} error={e.nationalId?.message}><Input dir="ltr" maxLength={14} {...register("nationalId")} aria-invalid={!!e.nationalId} /></Field>
        <Field label={t("customers.passportNo")} error={e.passportNo?.message}><Input dir="ltr" className="uppercase" {...register("passportNo")} aria-invalid={!!e.passportNo} /></Field>
        <Field label={t("customers.passportExpiry")}><Input type="date" {...register("passportExpiry")} /></Field>
        <Field label={t("common.city")}><Select {...register("city")}>{CITIES.map((c) => <option key={c.key} value={c.key}>{dir === "rtl" ? c.ar : c.en}</option>)}</Select></Field>
        <Field label={t("common.address")}><Input {...register("address")} /></Field>
        <Field label={t("customers.type")}><Select {...register("type")}>{(["individual", "family", "corporate", "vip"] as const).map((x) => <option key={x} value={x}>{td(`enums.customerType.${x}`)}</option>)}</Select></Field>
        <Field label={t("customers.source")}><Select {...register("source")}>{(["website", "office", "phone", "referral", "social"] as const).map((x) => <option key={x} value={x}>{td(`enums.customerSource.${x}`)}</option>)}</Select></Field>
        <Field label={t("common.assignedTo")} className="sm:col-span-2">
          <Select {...register("assignedTo")}>
            <option value="">{t("common.unassigned")}</option>
            {employees.filter((x) => x.active && (x.role === "sales" || x.role === "manager")).map((x) => <option key={x.id} value={x.id}>{nm(x)}</option>)}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}
