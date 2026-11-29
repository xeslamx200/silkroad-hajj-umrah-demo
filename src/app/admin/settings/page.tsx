"use client";
import * as React from "react";
import { toast } from "sonner";
import { Building2, CreditCard, Database, Globe2, Mail, MessageSquare, Plug, RotateCcw, Scale, ShieldCheck, Cloud } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardBody, CardHeader } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { PageHeader, RequirePerm } from "@/components/admin/common";
import type { Settings } from "@/lib/types";

export default function SettingsPage() {
  const seededAt = useData((s) => s.seededAt);
  return (
    <RequirePerm perm="settings.manage">
      {/* Re-mount after a demo reset so the form picks up the restored settings */}
      <SettingsForm key={seededAt} />
    </RequirePerm>
  );
}

function SettingsForm() {
  const { t, fmt } = useI18n();
  const settings = useData((s) => s.settings);
  const seededAt = useData((s) => s.seededAt);
  const updateSettings = useData((s) => s.updateSettings);
  const resetDemo = useData((s) => s.resetDemo);
  const [s, setS] = React.useState<Settings>(() => structuredClone(settings));
  const [confirmReset, setConfirmReset] = React.useState(false);
  // UTF-16 → ~2 bytes per char; the app only renders client-side, so localStorage is available
  const kb = Math.round(((localStorage.getItem("silkroad-demo-data") ?? "").length * 2) / 1024);

  const num = (v: string) => Math.max(0, Number(v) || 0);
  const save = () => {
    if (s.cancellation.partialRefundDays >= s.cancellation.fullRefundDays) { toast.error(t("validation.invalid")); return; }
    updateSettings(s);
    toast.success(t("settingsPage.saved"));
  };

  return (
    <>
      <PageHeader title={t("settingsPage.title")} description={t("settingsPage.sub")} actions={<Button onClick={save}>{t("common.saveChanges")}</Button>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={t("settingsPage.company")} icon={Building2} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label={t("settingsPage.phone")}><Input dir="ltr" value={s.companyPhone} onChange={(e) => setS({ ...s, companyPhone: e.target.value })} /></Field>
            <Field label={t("settingsPage.whatsapp")}><Input dir="ltr" value={s.companyWhatsapp} onChange={(e) => setS({ ...s, companyWhatsapp: e.target.value })} /></Field>
            <Field label={t("common.email")} className="sm:col-span-2"><Input dir="ltr" value={s.companyEmail} onChange={(e) => setS({ ...s, companyEmail: e.target.value })} /></Field>
            <Field label={t("settingsPage.addressAr")}><Input dir="rtl" value={s.companyAddress.ar} onChange={(e) => setS({ ...s, companyAddress: { ...s.companyAddress, ar: e.target.value } })} /></Field>
            <Field label={t("settingsPage.addressEn")}><Input dir="ltr" value={s.companyAddress.en} onChange={(e) => setS({ ...s, companyAddress: { ...s.companyAddress, en: e.target.value } })} /></Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("settingsPage.localization")} icon={Globe2} />
          <CardBody className="space-y-4">
            <Field label={t("settingsPage.currency")} hint={t("settingsPage.currencyHint")}>
              <Select value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value })}>
                {["EGP", "SAR", "USD"].map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Switch checked={s.arabicDigits} onCheckedChange={(v) => setS({ ...s, arabicDigits: v })} label={t("settingsPage.arabicDigits")} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("settingsPage.policies")} icon={ShieldCheck} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label={t("settingsPage.depositPercent")}><Input type="number" min={0} max={100} dir="ltr" value={s.depositPercent} onChange={(e) => setS({ ...s, depositPercent: Math.min(100, num(e.target.value)) })} /></Field>
            <Field label={t("settingsPage.almostFull")}><Input type="number" min={1} max={100} dir="ltr" value={s.almostFullThreshold} onChange={(e) => setS({ ...s, almostFullThreshold: Math.min(100, num(e.target.value)) })} /></Field>
            <Field label={t("settingsPage.passportValidity")} className="sm:col-span-2"><Input type="number" min={0} max={24} dir="ltr" value={s.passportMinValidityMonths} onChange={(e) => setS({ ...s, passportMinValidityMonths: num(e.target.value) })} /></Field>
            <div className="space-y-3 sm:col-span-2">
              <Switch checked={s.requireDocsForConfirm} onCheckedChange={(v) => setS({ ...s, requireDocsForConfirm: v })} label={t("settingsPage.requireDocs")} />
              <Switch checked={s.requireDepositForConfirm} onCheckedChange={(v) => setS({ ...s, requireDepositForConfirm: v })} label={t("settingsPage.requireDeposit")} />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("settingsPage.cancellation")} icon={Scale} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label={t("settingsPage.fullDays")}><Input type="number" min={0} dir="ltr" value={s.cancellation.fullRefundDays} onChange={(e) => setS({ ...s, cancellation: { ...s.cancellation, fullRefundDays: num(e.target.value) } })} /></Field>
            <Field label={t("settingsPage.fullPercent")}><Input type="number" min={0} max={100} dir="ltr" value={s.cancellation.fullRefundPercent} onChange={(e) => setS({ ...s, cancellation: { ...s.cancellation, fullRefundPercent: Math.min(100, num(e.target.value)) } })} /></Field>
            <Field label={t("settingsPage.partialDays")}><Input type="number" min={0} dir="ltr" value={s.cancellation.partialRefundDays} onChange={(e) => setS({ ...s, cancellation: { ...s.cancellation, partialRefundDays: num(e.target.value) } })} /></Field>
            <Field label={t("settingsPage.partialPercent")}><Input type="number" min={0} max={100} dir="ltr" value={s.cancellation.partialRefundPercent} onChange={(e) => setS({ ...s, cancellation: { ...s.cancellation, partialRefundPercent: Math.min(100, num(e.target.value)) } })} /></Field>
            <Field label={t("settingsPage.latePercent")}><Input type="number" min={0} max={100} dir="ltr" value={s.cancellation.lateRefundPercent} onChange={(e) => setS({ ...s, cancellation: { ...s.cancellation, lateRefundPercent: Math.min(100, num(e.target.value)) } })} /></Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("settingsPage.integrations")} description={t("settingsPage.integrationsHint")} icon={Plug} />
          <ul className="divide-y divide-line">
            {([[CreditCard, "intPayments"], [MessageSquare, "intSms"], [Mail, "intEmail"], [Cloud, "intStorage"], [ShieldCheck, "intAuth"]] as const).map(([Icon, k]) => (
              <li key={k} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="flex items-center gap-2.5"><Icon className="size-4 text-muted" />{t(`settingsPage.${k}`)}</span>
                <Badge tone="neutral">{t("settingsPage.notConnected")}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="border-bad/20">
          <CardHeader title={t("settingsPage.demoData")} description={t("settingsPage.demoDataHint")} icon={Database} />
          <CardBody className="space-y-3 text-sm">
            <p className="text-ink-soft">{t("settingsPage.seededAt", { date: seededAt ? fmt.dateTime(seededAt) : "—" })}</p>
            <p className="text-ink-soft">{t("settingsPage.storageUsed", { kb: fmt.number(kb) })}</p>
            <Button variant="danger-outline" onClick={() => setConfirmReset(true)}><RotateCcw /> {t("settingsPage.resetDemo")}</Button>
          </CardBody>
        </Card>
      </div>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={t("settingsPage.resetDemo")}
        description={t("settingsPage.resetConfirm")}
        confirmLabel={t("settingsPage.resetDemo")}
        onConfirm={() => { resetDemo(); setConfirmReset(false); toast.success(t("settingsPage.resetDone")); }}
      />
    </>
  );
}
