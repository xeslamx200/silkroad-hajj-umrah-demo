"use client";
import * as React from "react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { useCustomerSession } from "@/lib/session";
import { CITIES } from "@/lib/seed-content";
import { Button } from "@/components/ui/button";
import { Avatar, Card, CardBody, CardHeader } from "@/components/ui/misc";
import { Field, Input, Select } from "@/components/ui/form";

export default function PortalProfile() {
  const { t, td, nm, fmt, dir } = useI18n();
  const me = useCustomerSession()!;
  const update = useData((s) => s.updateCustomerProfile);
  const [phone, setPhone] = React.useState(me.phone);
  const [city, setCity] = React.useState(me.city);
  const [address, setAddress] = React.useState(me.address);
  const [err, setErr] = React.useState("");

  const locked = (label: string, value: React.ReactNode) => (
    <Field label={label} hint={<span className="inline-flex items-center gap-1"><Lock className="size-3" />{t("portal.lockedField")}</span>}>
      <div className="flex h-9 items-center rounded-md border border-line bg-subtle px-3 text-sm text-ink-soft">{value || "—"}</div>
    </Field>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={me.nameEn} size={56} />
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{nm(me)}</h1>
          <p className="font-mono text-xs text-muted" dir="ltr">{me.code} · {me.email}</p>
        </div>
      </div>
      <Card>
        <CardHeader title={t("portal.profileTitle")} description={t("portal.profileHint")} />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label={t("common.phone")} error={err} required>
            <Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err} />
          </Field>
          <Field label={t("common.city")}>
            <Select value={city} onChange={(e) => setCity(e.target.value)}>{CITIES.map((c) => <option key={c.key} value={c.key}>{dir === "rtl" ? c.ar : c.en}</option>)}</Select>
          </Field>
          <Field label={t("common.address")} className="sm:col-span-2"><Input value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
          {locked(t("common.nameEn"), me.nameEn)}
          {locked(t("common.nameAr"), me.nameAr)}
          {locked(t("common.email"), <span dir="ltr">{me.email}</span>)}
          {locked(t("customers.nationality"), td(`countries.${me.nationality}`))}
          {locked(t("customers.dob"), me.dob ? fmt.date(me.dob) : "")}
          {locked(t("customers.nationalId"), <span dir="ltr">{me.nationalId}</span>)}
          {locked(t("customers.passportNo"), <span dir="ltr">{me.passportNo}</span>)}
          {locked(t("customers.passportExpiry"), me.passportExpiry ? fmt.date(me.passportExpiry) : "")}
          <div className="sm:col-span-2">
            <Button onClick={() => {
              if (!/^\+?[\d\s-]{8,16}$/.test(phone)) { setErr(t("validation.phone")); return; }
              setErr("");
              update(me.id, { phone, city, address });
              toast.success(t("portal.profileSaved"));
            }}>{t("common.saveChanges")}</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
