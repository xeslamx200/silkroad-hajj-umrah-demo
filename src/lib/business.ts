// ------------------------------------------------------------------
// Business rules — the single source of truth for every calculation
// shown in the website, the admin dashboard and the customer portal.
// ------------------------------------------------------------------
import type {
  ActivityLog, AppNotification, Booking, BookingStatus, Customer, DocStatus, DocType, DocumentRecord,
  Employee, Expense, Flight, Hotel, Payment, PackageStatus, Room, Settings, TransportRun, TravelPackage,
  Traveler, Trip,
} from "./types";
import { daysBetween, parseDate, sum, todayIso, addDays } from "./utils";

export interface DemoData {
  version: number;
  seededAt: string;
  settings: Settings;
  employees: Employee[];
  hotels: Hotel[];
  packages: TravelPackage[];
  customers: Customer[];
  bookings: Booking[];
  travelers: Traveler[];
  documents: DocumentRecord[];
  payments: Payment[];
  expenses: Expense[];
  trips: Trip[];
  rooms: Room[];
  flights: Flight[];
  transport: TransportRun[];
  notifications: AppNotification[];
  activity: ActivityLog[];
  counters: { booking: number; customer: number; receipt: number; trip: number; pkg: number };
}

/** Statuses that hold seats and count toward contracted revenue */
export const ACTIVE_STATUSES: BookingStatus[] = [
  "new", "under_review", "waiting_documents", "waiting_payment", "confirmed", "completed",
];

export const REQUIRED_DOCS: DocType[] = ["passport", "photo"];

// ---------------- Bookings ----------------
export function bookingTravelers(d: Pick<DemoData, "travelers">, bookingId: string) {
  return d.travelers.filter((t) => t.bookingId === bookingId);
}

export function bookingGross(b: Booking, travelerCount: number) {
  return Math.max(0, b.pricePerPerson * travelerCount - (b.discount || 0));
}

/** Collected = completed payments minus completed refunds. Pending never counts. */
export function bookingPaid(payments: Payment[], bookingId: string) {
  let paid = 0;
  for (const p of payments) {
    if (p.bookingId !== bookingId || p.status !== "completed") continue;
    paid += p.kind === "refund" ? -p.amount : p.amount;
  }
  return paid;
}

export function bookingPending(payments: Payment[], bookingId: string) {
  return sum(
    payments.filter((p) => p.bookingId === bookingId && p.status === "pending" && p.kind !== "refund"),
    (p) => p.amount
  );
}

export interface BookingMoney {
  travelers: number;
  gross: number; // contract value (cancelled → fee retained)
  paid: number; // net collected
  pending: number;
  remaining: number;
  depositRequired: number;
  depositMet: boolean;
}

export function bookingMoney(d: Pick<DemoData, "travelers" | "payments" | "settings">, b: Booking): BookingMoney {
  const travelers = d.travelers.filter((t) => t.bookingId === b.id).length;
  const paid = bookingPaid(d.payments, b.id);
  const pending = bookingPending(d.payments, b.id);
  if (b.status === "cancelled") {
    return { travelers, gross: Math.max(0, paid), paid, pending: 0, remaining: 0, depositRequired: 0, depositMet: true };
  }
  const gross = bookingGross(b, travelers);
  const depositRequired = Math.round((gross * d.settings.depositPercent) / 100);
  return {
    travelers,
    gross,
    paid,
    pending,
    remaining: Math.max(0, gross - paid),
    depositRequired,
    depositMet: paid >= depositRequired && gross > 0,
  };
}

// ---------------- Documents ----------------
export function requiredDocsFor(t: Traveler): DocType[] {
  return t.nationality === "EG" ? [...REQUIRED_DOCS, "national_id"] : [...REQUIRED_DOCS];
}

/** Most relevant document of a type for a traveler (latest non-rejected, else latest) */
export function latestDoc(docs: DocumentRecord[], travelerId: string, type: DocType) {
  const list = docs
    .filter((x) => x.travelerId === travelerId && x.type === type)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  return list.find((x) => x.status !== "rejected") ?? list[0];
}

export function travelerDocStatuses(docs: DocumentRecord[], t: Traveler) {
  return requiredDocsFor(t).map((type) => {
    const doc = latestDoc(docs, t.id, type);
    const status: DocStatus = doc ? doc.status : "missing";
    return { type, status, doc };
  });
}

export function travelerDocOverall(docs: DocumentRecord[], t: Traveler): DocStatus {
  const st = travelerDocStatuses(docs, t).map((x) => x.status);
  if (st.includes("rejected")) return "rejected";
  if (st.includes("missing")) return "missing";
  if (st.includes("uploaded") || st.includes("under_review")) return "under_review";
  return "approved";
}

export function bookingDocSummary(d: Pick<DemoData, "travelers" | "documents">, bookingId: string) {
  const ts = d.travelers.filter((t) => t.bookingId === bookingId);
  let required = 0, approved = 0, missing = 0, pending = 0, rejected = 0;
  for (const t of ts) {
    for (const s of travelerDocStatuses(d.documents, t)) {
      required++;
      if (s.status === "approved") approved++;
      else if (s.status === "missing") missing++;
      else if (s.status === "rejected") rejected++;
      else pending++;
    }
  }
  return { required, approved, missing, pending, rejected, complete: required > 0 && approved === required };
}

export function passportValidForTrip(t: Traveler, returnDate: string, minMonths: number) {
  if (!t.passportExpiry) return false;
  const limit = parseDate(returnDate);
  limit.setMonth(limit.getMonth() + minMonths);
  return parseDate(t.passportExpiry) >= limit;
}

// ---------------- Packages & seats ----------------
export function packageReturnDate(p: TravelPackage, departure: string) {
  return addDays(departure, p.durationDays - 1);
}

export function departureSeats(d: Pick<DemoData, "bookings" | "travelers">, p: TravelPackage, date: string) {
  const dep = p.departures.find((x) => x.date === date);
  const total = dep?.seats ?? 0;
  const bookingIds = new Set(
    d.bookings
      .filter((b) => b.packageId === p.id && b.departureDate === date && b.status !== "cancelled")
      .map((b) => b.id)
  );
  const booked = d.travelers.filter((t) => bookingIds.has(t.bookingId)).length;
  return { total, booked, available: Math.max(0, total - booked) };
}

export function packageSeats(d: Pick<DemoData, "bookings" | "travelers">, p: TravelPackage) {
  let total = 0, booked = 0;
  for (const dep of p.departures) {
    const s = departureSeats(d, p, dep.date);
    total += s.total;
    booked += s.booked;
  }
  return { total, booked, available: Math.max(0, total - booked) };
}

export function upcomingDepartures(p: TravelPackage) {
  const today = todayIso();
  return p.departures.filter((x) => x.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

export function nextDeparture(p: TravelPackage) {
  return upcomingDepartures(p)[0] ?? [...p.departures].sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function packageStatus(d: Pick<DemoData, "bookings" | "travelers" | "settings">, p: TravelPackage): PackageStatus {
  if (p.publish === "draft") return "draft";
  if (p.publish === "archived") return "archived";
  const upcoming = upcomingDepartures(p);
  if (upcoming.length === 0) return "archived";
  let total = 0, booked = 0;
  for (const dep of upcoming) {
    const s = departureSeats(d, p, dep.date);
    total += s.total;
    booked += s.booked;
  }
  if (booked >= total) return "fully_booked";
  if (total > 0 && (booked / total) * 100 >= d.settings.almostFullThreshold) return "almost_full";
  return "available";
}

export function isPubliclyVisible(d: Pick<DemoData, "bookings" | "travelers" | "settings">, p: TravelPackage) {
  const s = packageStatus(d, p);
  return s === "available" || s === "almost_full" || s === "fully_booked";
}

export function minPrice(p: TravelPackage) {
  return Math.min(p.prices.double, p.prices.triple, p.prices.quad);
}

// ---------------- Confirmation checks ----------------
export type CheckKey = "travelers" | "documents" | "deposit" | "seats" | "passports";
export interface Check { key: CheckKey; ok: boolean; params?: Record<string, string | number> }

export function confirmationChecks(d: DemoData, b: Booking): Check[] {
  const p = d.packages.find((x) => x.id === b.packageId);
  const ts = d.travelers.filter((t) => t.bookingId === b.id);
  const money = bookingMoney(d, b);
  const docs = bookingDocSummary(d, b.id);
  const checks: Check[] = [{ key: "travelers", ok: ts.length > 0, params: { n: ts.length } }];
  if (d.settings.requireDocsForConfirm) {
    checks.push({ key: "documents", ok: docs.complete, params: { approved: docs.approved, required: docs.required } });
  }
  if (d.settings.requireDepositForConfirm) {
    checks.push({ key: "deposit", ok: money.depositMet, params: { percent: d.settings.depositPercent } });
  }
  if (p) {
    const seats = departureSeats(d, p, b.departureDate);
    // This booking's own travelers already occupy seats (non-cancelled), so it fits if not oversold
    checks.push({ key: "seats", ok: seats.booked <= seats.total, params: { available: seats.available } });
    const ret = packageReturnDate(p, b.departureDate);
    const invalid = ts.filter((t) => !passportValidForTrip(t, ret, d.settings.passportMinValidityMonths)).length;
    checks.push({ key: "passports", ok: invalid === 0, params: { n: invalid, months: d.settings.passportMinValidityMonths } });
  }
  return checks;
}

// ---------------- Cancellation policy ----------------
export function cancellationQuote(d: DemoData, b: Booking, onDate = todayIso()) {
  const paid = bookingPaid(d.payments, b.id);
  const days = daysBetween(onDate, b.departureDate);
  const c = d.settings.cancellation;
  let percent = c.lateRefundPercent;
  if (days >= c.fullRefundDays) percent = c.fullRefundPercent;
  else if (days >= c.partialRefundDays) percent = c.partialRefundPercent;
  const refund = Math.max(0, Math.round((paid * percent) / 100));
  return { paid, daysBefore: days, percent, refund, fee: Math.max(0, paid - refund) };
}

// ---------------- Rooms ----------------
export function travelerRooms(rooms: Room[], travelerId: string) {
  return rooms.filter((r) => r.occupantIds.includes(travelerId));
}

// ---------------- Finance ----------------
export function inRange(date: string, from?: string, to?: string) {
  const d = date.slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

export function financeSummary(d: DemoData, from?: string, to?: string) {
  const payments = d.payments.filter((p) => inRange(p.date, from, to));
  const collectedIn = sum(payments.filter((p) => p.status === "completed" && p.kind !== "refund"), (p) => p.amount);
  const refunds = sum(payments.filter((p) => p.status === "completed" && p.kind === "refund"), (p) => p.amount);
  const pending = sum(payments.filter((p) => p.status === "pending" && p.kind !== "refund"), (p) => p.amount);
  const expenses = sum(d.expenses.filter((e) => inRange(e.date, from, to)), (e) => e.amount);
  const bookings = d.bookings.filter((b) => inRange(b.createdAt, from, to));
  let revenue = 0;
  let outstanding = 0;
  for (const b of bookings) {
    const m = bookingMoney(d, b);
    revenue += m.gross;
  }
  // Outstanding balances are a point-in-time figure across all live bookings
  for (const b of d.bookings) {
    if (b.status === "cancelled") continue;
    outstanding += bookingMoney(d, b).remaining;
  }
  const collected = collectedIn - refunds;
  return { revenue, collected, collectedIn, refunds, pending, outstanding, expenses, net: collected - expenses };
}

export function monthKey(date: string) {
  return date.slice(0, 7);
}

export function lastNMonths(n: number, end = todayIso()) {
  const d = parseDate(end);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}
