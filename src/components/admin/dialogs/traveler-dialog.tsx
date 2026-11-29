"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { todayIso } from "@/lib/utils";
import { Dialog } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Checkbox, Field, Input, Select } from "../../ui/form";
import type { Relation, Traveler } from "@/lib/types";

const RELATIONS: Relation[] = ["self", "spouse", "son", "daughter", "father", "mother", "brother", "sister", "relative", "friend"];
const NATS = ["EG", "SA", "SD", "JO", "LY", "PS"] as const;

export function TravelerDialog({
  open, onOpenChange, bookingId, traveler,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  bookingId: string;
  traveler?: Traveler;
}) {
  const { t, td } = useI18n();
  const saveTraveler = useData((s) => s.saveTraveler);
  const schema = z
    .object({
      nameEn: z.string().trim().min(5, t("validation.minChars", { n: 5 })),
      nameAr: z.string().trim().min(3, t("validation.minChars", { n: 3 })),
      relation: z.string(),
      gender: z.enum(["male", "female"]),
      dob: z.string().min(1, t("validation.required")).refine((v) => v < todayIso(), t("validation.datePast")),
      nationality: z.string(),
      passportNo: z.string().trim().regex(/^[A-Za-z0-9]{6,9}$/, t("validation.passport")),
      passportExpiry: z.string().min(1, t("validation.required")),
      nationalId: z.string().trim(),
      specialNeeds: z.string(),
      verified: z.boolean(),
    })
    .superRefine((v, ctx) => {
      if (v.nationality === "EG" && v.nationalId && !/^\d{14}$/.test(v.nationalId)) ctx.addIssue({ code: "custom", path: ["nationalId"], message: t("validation.nationalId") });
    });
  type F = z.infer<typeof schema>;
  const empty: F = { nameEn: "", nameAr: "", relation: "relative", gender: "male", dob: "", nationality: "EG", passportNo: "", passportExpiry: "", nationalId: "", specialNeeds: "", verified: false };
  const { register, handleSubmit, reset, formState, watch, setValue } = useForm<F>({ resolver: zodResolver(schema), defaultValues: empty });
  const e = formState.errors;

  React.useEffect(() => {
    if (open) reset(traveler ? { ...empty, ...traveler } : empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, traveler]);

  const onSubmit = (v: F) => {
    const res = saveTraveler(bookingId, { ...v, passportNo: v.passportNo.toUpperCase(), relation: v.relation as Relation }, traveler?.id);
    if (!res.ok) {
      toast.error(td(`errors.${res.error}`));
      return;
    }
    toast.success(t("travelers.saved"));
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={traveler ? t("travelers.edit") : t("travelers.add")}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button onClick={handleSubmit(onSubmit)}>{t("common.save")}</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label={t("booking.fullNameEn")} error={e.nameEn?.message} required><Input dir="ltr" {...register("nameEn")} aria-invalid={!!e.nameEn} /></Field>
        <Field label={t("booking.fullNameAr")} error={e.nameAr?.message} required><Input dir="rtl" {...register("nameAr")} aria-invalid={!!e.nameAr} /></Field>
        <Field label={t("booking.relation")} required>
          <Select {...register("relation")}>{RELATIONS.map((r) => <option key={r} value={r}>{td(`enums.relation.${r}`)}</option>)}</Select>
        </Field>
        <Field label={t("booking.gender")} required>
          <Select {...register("gender")}><option value="male">{t("enums.gender.male")}</option><option value="female">{t("enums.gender.female")}</option></Select>
        </Field>
        <Field label={t("booking.dob")} error={e.dob?.message} required><Input type="date" max={todayIso()} {...register("dob")} aria-invalid={!!e.dob} /></Field>
        <Field label={t("booking.nationality")} required>
          <Select {...register("nationality")}>{NATS.map((n) => <option key={n} value={n}>{td(`countries.${n}`)}</option>)}</Select>
        </Field>
        <Field label={t("booking.passportNo")} error={e.passportNo?.message} required><Input dir="ltr" className="uppercase" {...register("passportNo")} aria-invalid={!!e.passportNo} /></Field>
        <Field label={t("booking.passportExpiry")} error={e.passportExpiry?.message} required><Input type="date" {...register("passportExpiry")} aria-invalid={!!e.passportExpiry} /></Field>
        {watch("nationality") === "EG" && (
          <Field label={t("booking.nationalId")} error={e.nationalId?.message}><Input dir="ltr" inputMode="numeric" maxLength={14} {...register("nationalId")} aria-invalid={!!e.nationalId} /></Field>
        )}
        <Field label={t("booking.specialNeeds")}><Input {...register("specialNeeds")} placeholder={t("booking.specialNeedsPh")} /></Field>
        <div className="sm:col-span-2">
          <Checkbox checked={watch("verified")} onChange={(v) => setValue("verified", v)} label={t("travelers.verified")} />
        </div>
      </form>
    </Dialog>
  );
}
