"use client";
import * as React from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { bookingMoney } from "@/lib/business";
import { todayIso } from "@/lib/utils";
import { Dialog } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Field, Input, Select, Textarea } from "../../ui/form";
import type { PaymentKind, PaymentMethod, PaymentStatus } from "@/lib/types";
import { useLookups } from "../common";

type Props = { open: boolean; onOpenChange: (v: boolean) => void; bookingId?: string };

/** Mounted only while open, so every opening starts from fresh defaults */
export function PaymentDialog(props: Props) {
  return props.open ? <PaymentDialogBody {...props} /> : null;
}

function PaymentDialogBody({ open, onOpenChange, bookingId: fixedBooking }: Props) {
  const { t, td, nm, fmt } = useI18n();
  const state = useData();
  const recordPayment = useData((s) => s.recordPayment);
  const lk = useLookups();
  const defaultsFor = (id: string): { kind: PaymentKind; amount: string } => {
    const b = state.bookings.find((x) => x.id === id);
    if (!b) return { kind: "installment", amount: "" };
    const m = bookingMoney(state, b);
    const pay = Math.max(0, m.remaining - m.pending);
    const k: PaymentKind = m.paid <= 0 ? "deposit" : "installment";
    return { kind: k, amount: String(k === "deposit" ? Math.min(pay, Math.max(0, m.depositRequired - m.paid)) || pay : pay) };
  };
  const [bookingId, setBookingId] = React.useState(fixedBooking ?? "");
  const [amount, setAmount] = React.useState(() => defaultsFor(fixedBooking ?? "").amount);
  const [kind, setKind] = React.useState<PaymentKind>(() => defaultsFor(fixedBooking ?? "").kind);
  const [method, setMethod] = React.useState<PaymentMethod>("bank_transfer");
  const [status, setStatus] = React.useState<PaymentStatus>("completed");
  const [date, setDate] = React.useState(todayIso());
  const [txRef, setTxRef] = React.useState("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const booking = state.bookings.find((b) => b.id === bookingId);
  const money = booking ? bookingMoney(state, booking) : undefined;
  const payable = money ? Math.max(0, money.remaining - money.pending) : 0;

  const eligible = state.bookings.filter((b) => b.status !== "cancelled" && bookingMoney(state, b).remaining > 0);
  const amt = Number(amount) || 0;
  const after = money ? (kind === "refund" ? money.remaining : Math.max(0, money.remaining - (status === "completed" ? amt : 0))) : 0;

  const submit = async () => {
    setError("");
    if (!booking) return setError(t("validation.required"));
    if (!(amt > 0)) return setError(t("paymentsAdmin.errors.amountPositive"));
    setSaving(true);
    await new Promise((r) => setTimeout(r, 350));
    const res = recordPayment({ bookingId: booking.id, amount: amt, date, method, kind, status, txRef, note: note || undefined });
    setSaving(false);
    if (!res.ok) {
      setError(td(`errors.${res.error}`));
      return;
    }
    const m2 = bookingMoney(useData.getState(), useData.getState().bookings.find((b) => b.id === booking.id)!);
    toast.success(t("paymentsAdmin.recorded", { amount: fmt.money(m2.remaining) }));
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("paymentsAdmin.record")}
      description={booking ? `${booking.ref} · ${nm(lk.customer.get(booking.customerId))}` : undefined}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button onClick={submit} loading={saving} disabled={!booking}>{t("paymentsAdmin.record")}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {!fixedBooking && (
          <Field label={t("paymentsAdmin.booking")} required className="sm:col-span-2">
            <Select value={bookingId} onChange={(e) => { const id = e.target.value; const d = defaultsFor(id); setBookingId(id); setKind(d.kind); setAmount(d.amount); }}>
              <option value="">{t("paymentsAdmin.selectBooking")}</option>
              {eligible.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.ref} — {nm(lk.customer.get(b.customerId))} ({fmt.money(bookingMoney(state, b).remaining)})
                </option>
              ))}
            </Select>
          </Field>
        )}
        {money && (
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-canvas p-3 text-center text-xs sm:col-span-2">
            <div><p className="text-muted">{t("bookings.total")}</p><p className="mt-0.5 text-sm font-semibold tabular">{fmt.money(money.gross)}</p></div>
            <div><p className="text-muted">{t("bookings.paid")}</p><p className="mt-0.5 text-sm font-semibold text-ok tabular">{fmt.money(money.paid)}</p></div>
            <div><p className="text-muted">{t("bookings.remaining")}</p><p className="mt-0.5 text-sm font-semibold text-bad tabular">{fmt.money(money.remaining)}</p></div>
          </div>
        )}
        <Field label={t("paymentsAdmin.kind")} required>
          <Select value={kind} onChange={(e) => setKind(e.target.value as PaymentKind)}>
            {(["deposit", "installment", "full", "refund"] as const).map((k) => <option key={k} value={k}>{td(`enums.paymentKind.${k}`)}</option>)}
          </Select>
        </Field>
        <Field
          label={t("common.amount")}
          required
          hint={money && kind !== "refund" ? (
            <button type="button" className="cursor-pointer text-blue-brand hover:underline" onClick={() => { setAmount(String(payable)); setKind("full"); }}>
              {t("paymentsAdmin.payFull")} ({fmt.money(payable)})
            </button>
          ) : undefined}
        >
          <Input type="number" min={1} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" aria-invalid={!!error} />
        </Field>
        <Field label={t("paymentsAdmin.method")} required>
          <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {(["cash", "bank_transfer", "card", "wallet"] as const).map((k) => <option key={k} value={k}>{td(`enums.paymentMethod.${k}`)}</option>)}
          </Select>
        </Field>
        <Field label={t("common.status")} required hint={status === "pending" ? t("paymentsAdmin.pendingNote") : undefined}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as PaymentStatus)}>
            <option value="completed">{t("enums.paymentStatus.completed")}</option>
            <option value="pending">{t("enums.paymentStatus.pending")}</option>
          </Select>
        </Field>
        <Field label={t("common.date")} required>
          <Input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={t("paymentsAdmin.txRef")}>
          <Input value={txRef} onChange={(e) => setTxRef(e.target.value)} dir="ltr" placeholder="TRF-000000" />
        </Field>
        <Field label={t("paymentsAdmin.note")} className="sm:col-span-2">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {money && kind !== "refund" && amt > 0 && (
          <p className="rounded-md bg-info-bg px-3 py-2 text-sm text-info sm:col-span-2">{t("paymentsAdmin.afterPayment", { amount: fmt.money(after) })}</p>
        )}
        {error && <p className="rounded-md bg-bad-bg px-3 py-2 text-sm text-bad sm:col-span-2" role="alert">{error}</p>}
      </div>
    </Dialog>
  );
}
