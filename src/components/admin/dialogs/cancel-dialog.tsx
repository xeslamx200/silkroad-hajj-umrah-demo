"use client";
import * as React from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { cancellationQuote } from "@/lib/business";
import { ConfirmDialog } from "../../ui/dialog";
import { Field, Textarea } from "../../ui/form";

type Props = { open: boolean; onOpenChange: (v: boolean) => void; bookingId: string };

export function CancelBookingDialog(props: Props) {
  return props.open ? <CancelBody {...props} /> : null;
}

function CancelBody({ open, onOpenChange, bookingId }: Props) {
  const { t, td, fmt } = useI18n();
  const state = useData();
  const cancelBooking = useData((s) => s.cancelBooking);
  const b = state.bookings.find((x) => x.id === bookingId);
  const [reason, setReason] = React.useState("");
  const [err, setErr] = React.useState("");
  if (!b) return null;
  const q = cancellationQuote(state, b);
  const seats = state.travelers.filter((x) => x.bookingId === b.id).length;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("bookings.cancelTitle", { ref: b.ref })}
      confirmLabel={t("bookings.cancelConfirm")}
      onConfirm={() => {
        if (reason.trim().length < 3) { setErr(t("validation.minChars", { n: 3 })); return; }
        const res = cancelBooking(b.id, reason.trim());
        if (!res.ok) { toast.error(td(`errors.${res.error}`)); return; }
        toast.success(res.value.refund > 0 ? t("bookings.cancelledRefund", { amount: fmt.money(res.value.refund) }) : t("bookings.cancelled"));
        onOpenChange(false);
      }}
    >
      <p className="text-sm leading-relaxed text-ink-soft">{t("bookings.cancelPolicy", { days: fmt.number(Math.max(0, q.daysBefore)), percent: q.percent })}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-canvas p-3 text-center text-xs">
        <div><dt className="text-muted">{t("bookings.cancelPaid")}</dt><dd className="mt-0.5 text-sm font-semibold tabular">{fmt.money(q.paid)}</dd></div>
        <div><dt className="text-muted">{t("bookings.cancelRefund")}</dt><dd className="mt-0.5 text-sm font-semibold text-ok tabular">{fmt.money(q.refund)}</dd></div>
        <div><dt className="text-muted">{t("bookings.cancelFee")}</dt><dd className="mt-0.5 text-sm font-semibold tabular">{fmt.money(q.fee)}</dd></div>
      </dl>
      <p className="mt-3 text-xs text-muted">{t("bookings.cancelSeats", { n: fmt.number(seats) })}</p>
      <Field label={t("bookings.cancelReason")} error={err} required className="mt-4">
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!err} />
      </Field>
    </ConfirmDialog>
  );
}
