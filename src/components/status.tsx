"use client";
import {
  CheckCircle2, Clock, FileWarning, FileX2, FileCheck2, FileUp, Wallet, XCircle, Sparkles, Search,
  Flag, CircleDashed, Plane, Home, Archive, PencilLine, Users, AlertTriangle, Hourglass, CircleCheck, Ban, type LucideIcon,
} from "lucide-react";
import { Badge, type Tone } from "./ui/misc";
import { useI18n } from "@/lib/i18n";
import type { BookingStatus, DocStatus, PackageStatus, PaymentStatus, TravelStatus, TripStatus } from "@/lib/types";

export const bookingStatusMeta: Record<BookingStatus, { tone: Tone; icon: LucideIcon }> = {
  new: { tone: "info", icon: Sparkles },
  under_review: { tone: "neutral", icon: Search },
  waiting_documents: { tone: "warn", icon: FileWarning },
  waiting_payment: { tone: "warn", icon: Wallet },
  confirmed: { tone: "ok", icon: CheckCircle2 },
  cancelled: { tone: "bad", icon: XCircle },
  completed: { tone: "navy", icon: Flag },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { td } = useI18n();
  const m = bookingStatusMeta[status];
  return <Badge tone={m.tone} icon={m.icon}>{td(`enums.bookingStatus.${status}`)}</Badge>;
}

const docMeta: Record<DocStatus, { tone: Tone; icon: LucideIcon }> = {
  missing: { tone: "bad", icon: FileX2 },
  uploaded: { tone: "info", icon: FileUp },
  under_review: { tone: "warn", icon: Clock },
  approved: { tone: "ok", icon: FileCheck2 },
  rejected: { tone: "bad", icon: AlertTriangle },
};
export function DocStatusBadge({ status }: { status: DocStatus }) {
  const { td } = useI18n();
  const m = docMeta[status];
  return <Badge tone={m.tone} icon={m.icon}>{td(`enums.docStatus.${status}`)}</Badge>;
}

const pkgMeta: Record<PackageStatus, { tone: Tone; icon: LucideIcon }> = {
  draft: { tone: "neutral", icon: PencilLine },
  available: { tone: "ok", icon: CircleCheck },
  almost_full: { tone: "warn", icon: Hourglass },
  fully_booked: { tone: "bad", icon: Users },
  archived: { tone: "neutral", icon: Archive },
};
export function PackageStatusBadge({ status }: { status: PackageStatus }) {
  const { td } = useI18n();
  const m = pkgMeta[status];
  return <Badge tone={m.tone} icon={m.icon}>{td(`enums.packageStatus.${status}`)}</Badge>;
}

const tripMeta: Record<TripStatus, { tone: Tone; icon: LucideIcon }> = {
  planning: { tone: "neutral", icon: CircleDashed },
  preparing: { tone: "warn", icon: Hourglass },
  ready: { tone: "info", icon: CheckCircle2 },
  in_progress: { tone: "teal", icon: Plane },
  returned: { tone: "ok", icon: Home },
  completed: { tone: "navy", icon: Flag },
};
export function TripStatusBadge({ status }: { status: TripStatus }) {
  const { td } = useI18n();
  const m = tripMeta[status];
  return <Badge tone={m.tone} icon={m.icon}>{td(`enums.tripStatus.${status}`)}</Badge>;
}

const payMeta: Record<PaymentStatus, { tone: Tone; icon: LucideIcon }> = {
  completed: { tone: "ok", icon: CheckCircle2 },
  pending: { tone: "warn", icon: Clock },
  failed: { tone: "bad", icon: XCircle },
};
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { td } = useI18n();
  const m = payMeta[status];
  return <Badge tone={m.tone} icon={m.icon}>{td(`enums.paymentStatus.${status}`)}</Badge>;
}

const travelMeta: Record<TravelStatus, { tone: Tone; icon: LucideIcon }> = {
  registered: { tone: "neutral", icon: CircleDashed },
  ready: { tone: "ok", icon: CheckCircle2 },
  traveling: { tone: "teal", icon: Plane },
  returned: { tone: "navy", icon: Home },
  cancelled: { tone: "bad", icon: Ban },
};
export function TravelStatusBadge({ status }: { status: TravelStatus }) {
  const { td } = useI18n();
  const m = travelMeta[status];
  return <Badge tone={m.tone} icon={m.icon}>{td(`enums.travelStatus.${status}`)}</Badge>;
}
