import { CreditCard, FileCheck2, FileWarning, FileX2, IdCard, PlaneTakeoff, Sparkles, Clock, FileUp, RefreshCw, type LucideIcon } from "lucide-react";
import type { NotificationType } from "@/lib/types";

export const NOTIF_ICON: Record<NotificationType, { icon: LucideIcon; cls: string }> = {
  booking_new: { icon: Sparkles, cls: "bg-info-bg text-info" },
  payment_recorded: { icon: CreditCard, cls: "bg-ok-bg text-ok" },
  payment_overdue: { icon: Clock, cls: "bg-bad-bg text-bad" },
  documents_missing: { icon: FileWarning, cls: "bg-warn-bg text-warn" },
  document_approved: { icon: FileCheck2, cls: "bg-ok-bg text-ok" },
  document_rejected: { icon: FileX2, cls: "bg-bad-bg text-bad" },
  document_uploaded: { icon: FileUp, cls: "bg-info-bg text-info" },
  departure_upcoming: { icon: PlaneTakeoff, cls: "bg-[#e3f7f8] text-teal-brand-dark" },
  passport_expiry: { icon: IdCard, cls: "bg-warn-bg text-warn" },
  booking_status: { icon: RefreshCw, cls: "bg-navy-50 text-navy-800" },
};
