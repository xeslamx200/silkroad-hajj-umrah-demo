"use client";
// ------------------------------------------------------------------
// Demo data store — persisted to localStorage (browser-only demo mode).
// Every workflow action lives here so business rules are enforced in
// one place regardless of which screen triggers them.
// ------------------------------------------------------------------
import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import type {
  ActivityLog, AppNotification, Booking, BookingStatus, Customer, DocumentRecord, Employee, Expense,
  Flight, Hotel, Payment, PaymentKind, PaymentMethod, PaymentStatus, Permission, Role, RoomType,
  Settings, TransportRun, TravelPackage, Traveler, Trip, Communication,
} from "./types";
import {
  bookingMoney, cancellationQuote, confirmationChecks, departureSeats, type Check, type DemoData,
} from "./business";
import { DATA_VERSION, generateSeed } from "./seed";
import { DEFAULT_ROLE_PERMISSIONS } from "./permissions";
import { currentActor } from "./prefs";
import { nowIso, todayIso, uid } from "./utils";

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string; checks?: Check[] };
const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string, checks?: Check[]): Result<never> => ({ ok: false, error, checks });

export type TravelerInput = Omit<Traveler, "id" | "bookingId" | "customerId" | "verified" | "travelStatus" | "tripId"> & {
  verified?: boolean;
};

export type CustomerInput = Omit<Customer, "id" | "code" | "registeredAt" | "notes" | "communications">;

export interface CreateBookingInput {
  customerId?: string;
  newCustomer?: CustomerInput;
  packageId: string;
  departureDate: string;
  roomType: RoomType;
  travelers: TravelerInput[];
  source: Booking["source"];
  specialRequests?: string;
  assignedTo?: string;
  discount?: number;
  initialStatus?: BookingStatus;
}

export interface PaymentInput {
  bookingId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  kind: PaymentKind;
  status: PaymentStatus;
  txRef?: string;
  note?: string;
}

interface Actions {
  ready: boolean;
  storageError: boolean;
  ensureSeeded: () => void;
  resetDemo: () => void;
  // customers
  saveCustomer: (input: CustomerInput, id?: string) => Result<string>;
  updateCustomerProfile: (id: string, patch: Partial<Pick<Customer, "phone" | "address" | "city" | "passportNo" | "passportExpiry">>) => void;
  addCustomerNote: (customerId: string, text: string) => void;
  addCommunication: (customerId: string, c: Omit<Communication, "id" | "at" | "employeeId">) => void;
  // bookings
  createBooking: (input: CreateBookingInput) => Result<{ id: string; ref: string; customerId: string }>;
  updateBooking: (id: string, patch: Partial<Pick<Booking, "roomType" | "discount" | "specialRequests" | "departureDate">>) => Result;
  setBookingStatus: (id: string, to: BookingStatus) => Result;
  cancelBooking: (id: string, reason: string) => Result<{ refund: number }>;
  assignBooking: (id: string, employeeId: string | undefined) => void;
  addBookingNote: (id: string, text: string) => void;
  // travelers
  saveTraveler: (bookingId: string, input: TravelerInput, id?: string) => Result<string>;
  removeTraveler: (id: string) => Result;
  verifyTraveler: (id: string, verified: boolean) => void;
  // documents
  uploadDocument: (d: Omit<DocumentRecord, "id" | "uploadedAt" | "status" | "uploadedBy"> & { uploadedBy?: string }) => string;
  reviewDocument: (id: string, status: "under_review" | "approved" | "rejected", reason?: string, notes?: string) => void;
  deleteDocument: (id: string) => void;
  // packages
  savePackage: (pkg: Omit<TravelPackage, "id" | "code" | "createdAt" | "updatedAt"> & { code?: string }, id?: string) => string;
  setPublish: (id: string, state: TravelPackage["publish"]) => void;
  deletePackage: (id: string) => "deleted" | "archived";
  // operations
  saveTrip: (trip: Omit<Trip, "id" | "code" | "createdAt"> & { code?: string }, id?: string) => string;
  deleteTrip: (id: string) => Result;
  assignToTrip: (tripId: string, travelerIds: string[]) => Result<number>;
  unassignFromTrip: (travelerId: string) => void;
  addRooms: (tripId: string, hotelId: string, type: RoomType, count: number, startNo: number) => void;
  deleteRoom: (roomId: string) => Result;
  assignRoom: (roomId: string, travelerId: string) => Result;
  unassignRoom: (roomId: string, travelerId: string) => void;
  autoAllocate: (tripId: string, hotelId: string) => Result<number>;
  saveHotel: (h: Omit<Hotel, "id">, id?: string) => string;
  saveFlight: (f: Omit<Flight, "id">, id?: string) => string;
  deleteFlight: (id: string) => void;
  saveTransport: (t: Omit<TransportRun, "id">, id?: string) => string;
  deleteTransport: (id: string) => void;
  // finance
  recordPayment: (input: PaymentInput) => Result<string>;
  setPaymentStatus: (id: string, status: PaymentStatus) => void;
  saveExpense: (e: Omit<Expense, "id" | "recordedBy">, id?: string) => string;
  deleteExpense: (id: string) => void;
  // admin
  saveEmployee: (e: Omit<Employee, "id">, id?: string) => Result<string>;
  updateSettings: (patch: Partial<Settings>) => void;
  togglePermission: (role: Role, perm: Permission) => void;
  resetPermissions: () => void;
  // notifications
  markRead: (id: string) => void;
  markAllRead: (audience: "staff" | "customer", customerId?: string) => void;
}

export type Store = DemoData & Actions;

const EMPTY: DemoData = {
  version: DATA_VERSION, seededAt: "", settings: undefined as unknown as Settings,
  employees: [], hotels: [], packages: [], customers: [], bookings: [], travelers: [], documents: [],
  payments: [], expenses: [], trips: [], rooms: [], flights: [], transport: [], notifications: [], activity: [],
  counters: { booking: 0, customer: 0, receipt: 0, trip: 0, pkg: 0 },
};

let onStorageError: (() => void) | null = null;
export function setStorageErrorHandler(fn: () => void) {
  onStorageError = fn;
}

const safeStorage: StateStorage = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      onStorageError?.();
    }
  },
  removeItem: (k) => localStorage.removeItem(k),
};

function dataOnly(s: Store): DemoData {
  const {
    version, seededAt, settings, employees, hotels, packages, customers, bookings, travelers, documents,
    payments, expenses, trips, rooms, flights, transport, notifications, activity, counters,
  } = s;
  return {
    version, seededAt, settings, employees, hotels, packages, customers, bookings, travelers, documents,
    payments, expenses, trips, rooms, flights, transport, notifications, activity, counters,
  };
}

// ---------- helpers that mutate an immer draft ----------
function log(s: DemoData, action: string, module: string, recordRef: string, link?: string) {
  const entry: ActivityLog = { id: uid("ac"), at: nowIso(), actor: currentActor(), action, module, recordRef, link };
  s.activity.unshift(entry);
  if (s.activity.length > 400) s.activity.length = 400;
}

function notify(s: DemoData, n: Omit<AppNotification, "id" | "at" | "read">) {
  s.notifications.unshift({ ...n, id: uid("nt"), at: nowIso(), read: false });
  if (s.notifications.length > 300) s.notifications.length = 300;
}

function timeline(b: Booking, type: string, params?: Record<string, string | number>) {
  b.timeline.push({ id: uid("tl"), at: nowIso(), type, actor: actorForTimeline(), params });
  b.updatedAt = nowIso();
}

function actorForTimeline() {
  const a = currentActor();
  return a.startsWith("customer:") ? "customer" : a;
}

function nextRef(s: DemoData) {
  s.counters.booking += 1;
  const d = todayIso();
  return { id: `b${s.counters.booking}`, ref: `SR-${d.slice(2, 4)}${d.slice(5, 7)}-${s.counters.booking}` };
}

function newCustomer(s: DemoData, input: CustomerInput): Customer {
  s.counters.customer += 1;
  const c: Customer = {
    ...input,
    id: `c${s.counters.customer}`,
    code: `CU-${s.counters.customer}`,
    registeredAt: nowIso(),
    notes: [],
    communications: [],
  };
  s.customers.unshift(c);
  return c;
}

function travelStatusFor(status: BookingStatus): Traveler["travelStatus"] {
  if (status === "confirmed") return "ready";
  if (status === "completed") return "returned";
  if (status === "cancelled") return "cancelled";
  return "registered";
}

export const useData = create<Store>()(
  persist(
    immer((set, get) => ({
      ...EMPTY,
      ready: false,
      storageError: false,

      ensureSeeded: () => {
        const s = get();
        if (!s.seededAt || s.version !== DATA_VERSION || !s.settings) {
          set(() => ({ ...generateSeed(), ready: true }));
        } else if (!s.ready) {
          set((d) => {
            d.ready = true;
          });
        }
      },

      resetDemo: () => set(() => ({ ...generateSeed(), ready: true })),

      // ---------------- Customers ----------------
      saveCustomer: (input, id) => {
        const s = get();
        const email = input.email.trim().toLowerCase();
        if (email && s.customers.some((c) => c.email.toLowerCase() === email && c.id !== id)) {
          return fail("emailExists");
        }
        let resultId = id ?? "";
        set((d) => {
          if (id) {
            const c = d.customers.find((x) => x.id === id);
            if (!c) return;
            Object.assign(c, input);
            log(d, "customer_updated", "customers", c.code, `/admin/customers/${c.id}`);
          } else {
            const c = newCustomer(d, input);
            resultId = c.id;
            log(d, "customer_created", "customers", c.code, `/admin/customers/${c.id}`);
          }
        });
        return ok(resultId);
      },

      updateCustomerProfile: (id, patch) =>
        set((d) => {
          const c = d.customers.find((x) => x.id === id);
          if (!c) return;
          Object.assign(c, patch);
          log(d, "profile_updated", "customers", c.code, `/admin/customers/${c.id}`);
        }),

      addCustomerNote: (customerId, text) =>
        set((d) => {
          const c = d.customers.find((x) => x.id === customerId);
          if (!c) return;
          c.notes.unshift({ id: uid("n"), at: nowIso(), authorId: currentActor(), text });
          log(d, "note_added", "customers", c.code, `/admin/customers/${c.id}`);
        }),

      addCommunication: (customerId, comm) =>
        set((d) => {
          const c = d.customers.find((x) => x.id === customerId);
          if (!c) return;
          c.communications.unshift({ ...comm, id: uid("cm"), at: nowIso(), employeeId: currentActor() });
          log(d, "communication_logged", "customers", c.code, `/admin/customers/${c.id}`);
        }),

      // ---------------- Bookings ----------------
      createBooking: (input) => {
        const s = get();
        const pkg = s.packages.find((p) => p.id === input.packageId);
        if (!pkg) return fail("packageNotFound");
        if (input.travelers.length === 0) return fail("noTravelers");
        const seats = departureSeats(s, pkg, input.departureDate);
        if (seats.total === 0) return fail("departureNotFound");
        if (seats.available < input.travelers.length) return fail("notEnoughSeats");

        let out = { id: "", ref: "", customerId: "" };
        set((d) => {
          let customer: Customer | undefined = input.customerId ? d.customers.find((c) => c.id === input.customerId) : undefined;
          if (!customer && input.newCustomer) {
            const email = input.newCustomer.email.trim().toLowerCase();
            customer = d.customers.find((c) => email && c.email.toLowerCase() === email);
            if (!customer) {
              customer = newCustomer(d, input.newCustomer);
              log(d, "customer_created", "customers", customer.code, `/admin/customers/${customer.id}`);
            }
          }
          if (!customer) return;
          const { id, ref } = nextRef(d);
          const status = input.initialStatus ?? "new";
          const b: Booking = {
            id, ref,
            customerId: customer.id,
            packageId: pkg.id,
            departureDate: input.departureDate,
            roomType: input.roomType,
            pricePerPerson: pkg.prices[input.roomType],
            discount: input.discount ?? 0,
            status,
            assignedTo: input.assignedTo,
            source: input.source,
            createdAt: nowIso(),
            updatedAt: nowIso(),
            notes: [],
            timeline: [],
            specialRequests: input.specialRequests,
          };
          timeline(b, "created", { source: input.source });
          if (input.assignedTo) timeline(b, "assigned", { employee: input.assignedTo });
          d.bookings.unshift(b);
          input.travelers.forEach((t, i) => {
            d.travelers.push({
              ...t,
              id: uid("t"),
              bookingId: id,
              customerId: customer!.id,
              verified: t.verified ?? false,
              travelStatus: "registered",
              relation: i === 0 && t.relation === undefined ? "self" : t.relation,
            });
          });
          notify(d, {
            type: "booking_new", audience: "staff",
            params: { ref, name: customer.nameEn, nameAr: customer.nameAr }, link: `/admin/bookings/${id}`,
          });
          notify(d, {
            type: "booking_status", audience: "customer", customerId: customer.id,
            params: { ref, status }, link: `/portal/bookings/${id}`,
          });
          log(d, "booking_created", "bookings", ref, `/admin/bookings/${id}`);
          out = { id, ref, customerId: customer.id };
        });
        return out.id ? ok(out) : fail("customerRequired");
      },

      updateBooking: (id, patch) => {
        const s = get();
        const b = s.bookings.find((x) => x.id === id);
        if (!b) return fail("notFound");
        const pkg = s.packages.find((p) => p.id === b.packageId)!;
        if (patch.departureDate && patch.departureDate !== b.departureDate) {
          const count = s.travelers.filter((t) => t.bookingId === id).length;
          if (departureSeats(s, pkg, patch.departureDate).available < count) return fail("notEnoughSeats");
        }
        set((d) => {
          const bk = d.bookings.find((x) => x.id === id)!;
          if (patch.roomType && patch.roomType !== bk.roomType) {
            bk.roomType = patch.roomType;
            bk.pricePerPerson = pkg.prices[patch.roomType];
          }
          if (patch.discount !== undefined) bk.discount = Math.max(0, patch.discount);
          if (patch.specialRequests !== undefined) bk.specialRequests = patch.specialRequests;
          if (patch.departureDate && patch.departureDate !== bk.departureDate) {
            bk.departureDate = patch.departureDate;
            // Moving dates detaches the booking from its previous trip
            if (bk.tripId) {
              for (const t of d.travelers.filter((x) => x.bookingId === id)) {
                t.tripId = undefined;
                for (const r of d.rooms) r.occupantIds = r.occupantIds.filter((o) => o !== t.id);
              }
              bk.tripId = undefined;
            }
          }
          timeline(bk, "updated");
          log(d, "booking_updated", "bookings", bk.ref, `/admin/bookings/${id}`);
        });
        return ok(undefined);
      },

      setBookingStatus: (id, to) => {
        const s = get();
        const b = s.bookings.find((x) => x.id === id);
        if (!b) return fail("notFound");
        if (b.status === to) return ok(undefined);
        if (b.status === "cancelled") return fail("cancelledLocked");
        if (to === "cancelled") return fail("useCancel");
        if (to === "confirmed") {
          const checks = confirmationChecks(s, b);
          if (checks.some((c) => !c.ok)) return fail("checksFailed", checks);
        }
        if (to === "completed" && b.status !== "confirmed") return fail("completeRequiresConfirmed");
        set((d) => {
          const bk = d.bookings.find((x) => x.id === id)!;
          const from = bk.status;
          bk.status = to;
          for (const t of d.travelers.filter((x) => x.bookingId === id)) t.travelStatus = travelStatusFor(to);
          timeline(bk, "status_changed", { from, to });
          notify(d, { type: "booking_status", audience: "customer", customerId: bk.customerId, params: { ref: bk.ref, status: to }, link: `/portal/bookings/${id}` });
          log(d, "booking_status", "bookings", bk.ref, `/admin/bookings/${id}`);
        });
        return ok(undefined);
      },

      cancelBooking: (id, reason) => {
        const s = get();
        const b = s.bookings.find((x) => x.id === id);
        if (!b) return fail("notFound");
        if (b.status === "cancelled") return fail("alreadyCancelled");
        if (b.status === "completed") return fail("completedLocked");
        const q = cancellationQuote(s, b);
        set((d) => {
          const bk = d.bookings.find((x) => x.id === id)!;
          const from = bk.status;
          if (q.refund > 0) {
            d.counters.receipt += 1;
            const lastMethod = [...d.payments].reverse().find((p) => p.bookingId === id && p.kind !== "refund")?.method ?? "bank_transfer";
            d.payments.unshift({
              id: uid("pay"), receiptNo: `RC-${d.counters.receipt}`, bookingId: id, customerId: bk.customerId,
              amount: q.refund, date: todayIso(), method: lastMethod, kind: "refund", status: "completed",
              txRef: `RFD-${d.counters.receipt}`, recordedBy: currentActor(), note: reason,
            });
            timeline(bk, "refund_recorded", { amount: q.refund });
          }
          bk.status = "cancelled";
          bk.cancellation = { at: nowIso(), reason, by: currentActor(), refundAmount: q.refund, feeRetained: q.fee };
          for (const t of d.travelers.filter((x) => x.bookingId === id)) {
            t.travelStatus = "cancelled";
            t.tripId = undefined;
            for (const r of d.rooms) r.occupantIds = r.occupantIds.filter((o) => o !== t.id);
          }
          bk.tripId = undefined;
          timeline(bk, "status_changed", { from, to: "cancelled" });
          notify(d, { type: "booking_status", audience: "customer", customerId: bk.customerId, params: { ref: bk.ref, status: "cancelled" }, link: `/portal/bookings/${id}` });
          log(d, "booking_cancelled", "bookings", bk.ref, `/admin/bookings/${id}`);
        });
        return ok({ refund: q.refund });
      },

      assignBooking: (id, employeeId) =>
        set((d) => {
          const b = d.bookings.find((x) => x.id === id);
          if (!b) return;
          b.assignedTo = employeeId;
          timeline(b, "assigned", { employee: employeeId ?? "" });
          log(d, "booking_assigned", "bookings", b.ref, `/admin/bookings/${id}`);
        }),

      addBookingNote: (id, text) =>
        set((d) => {
          const b = d.bookings.find((x) => x.id === id);
          if (!b) return;
          b.notes.unshift({ id: uid("n"), at: nowIso(), authorId: currentActor(), text });
          timeline(b, "note_added");
          log(d, "note_added", "bookings", b.ref, `/admin/bookings/${id}`);
        }),

      // ---------------- Travelers ----------------
      saveTraveler: (bookingId, input, id) => {
        const s = get();
        const b = s.bookings.find((x) => x.id === bookingId);
        if (!b) return fail("notFound");
        if (!id) {
          if (b.status === "cancelled" || b.status === "completed") return fail("bookingLocked");
          const pkg = s.packages.find((p) => p.id === b.packageId)!;
          if (departureSeats(s, pkg, b.departureDate).available < 1) return fail("notEnoughSeats");
        }
        let newId = id ?? "";
        set((d) => {
          const bk = d.bookings.find((x) => x.id === bookingId)!;
          if (id) {
            const t = d.travelers.find((x) => x.id === id);
            if (!t) return;
            Object.assign(t, input);
            timeline(bk, "traveler_updated", { name: input.nameEn });
            log(d, "traveler_updated", "travelers", input.nameEn, `/admin/bookings/${bookingId}`);
          } else {
            newId = uid("t");
            d.travelers.push({
              ...input, id: newId, bookingId, customerId: bk.customerId, verified: input.verified ?? false,
              travelStatus: travelStatusFor(bk.status),
            });
            timeline(bk, "traveler_added", { name: input.nameEn });
            log(d, "traveler_added", "travelers", input.nameEn, `/admin/bookings/${bookingId}`);
          }
        });
        return ok(newId);
      },

      removeTraveler: (id) => {
        const s = get();
        const t = s.travelers.find((x) => x.id === id);
        if (!t) return fail("notFound");
        const count = s.travelers.filter((x) => x.bookingId === t.bookingId).length;
        if (count <= 1) return fail("lastTraveler");
        set((d) => {
          d.travelers = d.travelers.filter((x) => x.id !== id);
          for (const r of d.rooms) r.occupantIds = r.occupantIds.filter((o) => o !== id);
          const bk = d.bookings.find((x) => x.id === t.bookingId);
          if (bk) timeline(bk, "traveler_removed", { name: t.nameEn });
          log(d, "traveler_removed", "travelers", t.nameEn, `/admin/bookings/${t.bookingId}`);
        });
        return ok(undefined);
      },

      verifyTraveler: (id, verified) =>
        set((d) => {
          const t = d.travelers.find((x) => x.id === id);
          if (!t) return;
          t.verified = verified;
          log(d, verified ? "traveler_verified" : "traveler_unverified", "travelers", t.nameEn, `/admin/bookings/${t.bookingId}`);
        }),

      // ---------------- Documents ----------------
      uploadDocument: (doc) => {
        const id = uid("doc");
        set((d) => {
          const actor = currentActor();
          const by = doc.uploadedBy ?? (actor.startsWith("customer:") ? "customer" : actor);
          d.documents.unshift({ ...doc, id, uploadedAt: nowIso(), uploadedBy: by, status: "uploaded" });
          const t = doc.travelerId ? d.travelers.find((x) => x.id === doc.travelerId) : undefined;
          if (by === "customer") {
            notify(d, {
              type: "document_uploaded", audience: "staff",
              params: { name: t?.nameEn ?? "", nameAr: t?.nameAr ?? "", doc: doc.type }, link: `/admin/documents?status=uploaded`,
            });
          }
          const bk = doc.bookingId ? d.bookings.find((x) => x.id === doc.bookingId) : undefined;
          if (bk) timeline(bk, "document_uploaded", { doc: doc.type, name: t?.nameEn ?? "" });
          log(d, "document_uploaded", "documents", doc.fileName, `/admin/documents`);
        });
        return id;
      },

      reviewDocument: (id, status, reason, notes) =>
        set((d) => {
          const doc = d.documents.find((x) => x.id === id);
          if (!doc) return;
          doc.status = status;
          if (notes !== undefined) doc.notes = notes;
          if (status === "approved" || status === "rejected") {
            doc.reviewerId = currentActor();
            doc.reviewedAt = nowIso();
            doc.rejectionReason = status === "rejected" ? reason : undefined;
            notify(d, {
              type: status === "approved" ? "document_approved" : "document_rejected", audience: "customer",
              customerId: doc.customerId, params: { doc: doc.type, ref: d.bookings.find((b) => b.id === doc.bookingId)?.ref ?? "" },
              link: "/portal/documents",
            });
            const bk = doc.bookingId ? d.bookings.find((x) => x.id === doc.bookingId) : undefined;
            if (bk) timeline(bk, status === "approved" ? "document_approved" : "document_rejected", { doc: doc.type });
          }
          log(d, status === "approved" ? "document_approved" : status === "rejected" ? "document_rejected" : "document_review_started", "documents", doc.fileName, "/admin/documents");
        }),

      deleteDocument: (id) =>
        set((d) => {
          const doc = d.documents.find((x) => x.id === id);
          d.documents = d.documents.filter((x) => x.id !== id);
          if (doc) log(d, "document_deleted", "documents", doc.fileName, "/admin/documents");
        }),

      // ---------------- Packages ----------------
      savePackage: (pkg, id) => {
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const p = d.packages.find((x) => x.id === id);
            if (!p) return;
            Object.assign(p, pkg, { updatedAt: nowIso() });
            log(d, "package_updated", "packages", p.code, `/admin/packages/${id}`);
          } else {
            d.counters.pkg += 1;
            outId = `p${d.counters.pkg}-${uid().slice(-4)}`;
            const code = pkg.code || `${pkg.type === "hajj" ? "HJ" : "UM"}-${pkg.tier.slice(0, 3).toUpperCase()}-${String(pkg.durationDays).padStart(2, "0")}${d.counters.pkg}`;
            d.packages.unshift({ ...pkg, id: outId, code, createdAt: nowIso(), updatedAt: nowIso() });
            log(d, "package_created", "packages", code, `/admin/packages/${outId}`);
          }
        });
        return outId;
      },

      setPublish: (id, state) =>
        set((d) => {
          const p = d.packages.find((x) => x.id === id);
          if (!p) return;
          p.publish = state;
          p.updatedAt = nowIso();
          log(d, state === "published" ? "package_published" : state === "archived" ? "package_archived" : "package_unpublished", "packages", p.code, `/admin/packages/${id}`);
        }),

      deletePackage: (id) => {
        const hasBookings = get().bookings.some((b) => b.packageId === id);
        set((d) => {
          const p = d.packages.find((x) => x.id === id);
          if (!p) return;
          if (hasBookings) {
            p.publish = "archived";
            log(d, "package_archived", "packages", p.code, `/admin/packages/${id}`);
          } else {
            d.packages = d.packages.filter((x) => x.id !== id);
            log(d, "package_deleted", "packages", p.code);
          }
        });
        return hasBookings ? "archived" : "deleted";
      },

      // ---------------- Trips & rooms ----------------
      saveTrip: (trip, id) => {
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const t = d.trips.find((x) => x.id === id);
            if (!t) return;
            const statusChanged = trip.status !== t.status;
            Object.assign(t, trip);
            // Trip progress drives each assigned pilgrim's travel status
            if (statusChanged) {
              const next = t.status === "in_progress" ? "traveling" : t.status === "returned" || t.status === "completed" ? "returned" : null;
              if (next) for (const tr of d.travelers) if (tr.tripId === id && tr.travelStatus !== "cancelled") tr.travelStatus = next;
            }
            log(d, "trip_updated", "trips", t.code, `/admin/trips/${id}`);
          } else {
            d.counters.trip += 1;
            outId = `tr${d.counters.trip}-${uid().slice(-4)}`;
            const code = trip.code || `TR-${trip.departureDate.slice(2, 4)}${trip.departureDate.slice(5, 7)}-${String(d.counters.trip).padStart(2, "0")}`;
            d.trips.unshift({ ...trip, id: outId, code, createdAt: nowIso() });
            log(d, "trip_created", "trips", code, `/admin/trips/${outId}`);
          }
        });
        return outId;
      },

      deleteTrip: (id) => {
        if (get().travelers.some((t) => t.tripId === id)) return fail("tripHasTravelers");
        set((d) => {
          const t = d.trips.find((x) => x.id === id);
          d.trips = d.trips.filter((x) => x.id !== id);
          d.rooms = d.rooms.filter((r) => r.tripId !== id);
          if (t) log(d, "trip_deleted", "trips", t.code);
        });
        return ok(undefined);
      },

      assignToTrip: (tripId, travelerIds) => {
        const s = get();
        const trip = s.trips.find((x) => x.id === tripId);
        if (!trip) return fail("notFound");
        const current = s.travelers.filter((t) => t.tripId === tripId).length;
        const fresh = travelerIds.filter((id) => s.travelers.find((t) => t.id === id)?.tripId !== tripId);
        if (current + fresh.length > trip.capacity) return fail("tripCapacity");
        set((d) => {
          for (const id of fresh) {
            const t = d.travelers.find((x) => x.id === id);
            if (!t || t.travelStatus === "cancelled") continue;
            if (t.tripId && t.tripId !== tripId) for (const r of d.rooms) if (r.tripId === t.tripId) r.occupantIds = r.occupantIds.filter((o) => o !== id);
            t.tripId = tripId;
            const bk = d.bookings.find((b) => b.id === t.bookingId);
            if (bk) bk.tripId = tripId;
          }
          log(d, "travelers_assigned", "trips", trip.code, `/admin/trips/${tripId}`);
        });
        return ok(fresh.length);
      },

      unassignFromTrip: (travelerId) =>
        set((d) => {
          const t = d.travelers.find((x) => x.id === travelerId);
          if (!t || !t.tripId) return;
          const trip = d.trips.find((x) => x.id === t.tripId);
          for (const r of d.rooms) if (r.tripId === t.tripId) r.occupantIds = r.occupantIds.filter((o) => o !== travelerId);
          t.tripId = undefined;
          if (trip) log(d, "traveler_unassigned", "trips", trip.code, `/admin/trips/${trip.id}`);
        }),

      addRooms: (tripId, hotelId, type, count, startNo) =>
        set((d) => {
          const cap = type === "double" ? 2 : type === "triple" ? 3 : 4;
          const existing = new Set(d.rooms.filter((r) => r.tripId === tripId && r.hotelId === hotelId).map((r) => r.roomNo));
          let no = startNo;
          for (let i = 0; i < count; i++) {
            while (existing.has(String(no))) no++;
            d.rooms.push({ id: uid("rm"), tripId, hotelId, roomNo: String(no), type, capacity: cap, occupantIds: [] });
            existing.add(String(no));
            no++;
          }
          const trip = d.trips.find((x) => x.id === tripId);
          if (trip) log(d, "rooms_added", "trips", trip.code, `/admin/trips/${tripId}`);
        }),

      deleteRoom: (roomId) => {
        const r = get().rooms.find((x) => x.id === roomId);
        if (!r) return fail("notFound");
        if (r.occupantIds.length) return fail("roomNotEmpty");
        set((d) => {
          d.rooms = d.rooms.filter((x) => x.id !== roomId);
        });
        return ok(undefined);
      },

      assignRoom: (roomId, travelerId) => {
        const s = get();
        const room = s.rooms.find((r) => r.id === roomId);
        const t = s.travelers.find((x) => x.id === travelerId);
        if (!room || !t) return fail("notFound");
        if (t.tripId !== room.tripId) return fail("notOnTrip");
        if (room.occupantIds.includes(travelerId)) return ok(undefined);
        if (room.occupantIds.length >= room.capacity) return fail("roomFull");
        set((d) => {
          // A traveler has exactly one room per hotel on a trip — move if needed
          for (const r of d.rooms) {
            if (r.tripId === room.tripId && r.hotelId === room.hotelId) r.occupantIds = r.occupantIds.filter((o) => o !== travelerId);
          }
          d.rooms.find((r) => r.id === roomId)!.occupantIds.push(travelerId);
        });
        return ok(undefined);
      },

      unassignRoom: (roomId, travelerId) =>
        set((d) => {
          const r = d.rooms.find((x) => x.id === roomId);
          if (r) r.occupantIds = r.occupantIds.filter((o) => o !== travelerId);
        }),

      autoAllocate: (tripId, hotelId) => {
        const s = get();
        const tripTravelers = s.travelers.filter((t) => t.tripId === tripId);
        const roomsHere = s.rooms.filter((r) => r.tripId === tripId && r.hotelId === hotelId);
        const placed = new Set(roomsHere.flatMap((r) => r.occupantIds));
        const unplaced = tripTravelers.filter((t) => !placed.has(t.id));
        if (unplaced.length === 0) return ok(0);
        let count = 0;
        set((d) => {
          const rooms = d.rooms.filter((r) => r.tripId === tripId && r.hotelId === hotelId);
          // Keep families together: group by booking, fill rooms booking by booking
          const byBooking = new Map<string, Traveler[]>();
          for (const t of unplaced) byBooking.set(t.bookingId, [...(byBooking.get(t.bookingId) ?? []), t]);
          for (const group of byBooking.values()) {
            for (const t of group) {
              const sameFamily = rooms.find((r) => r.occupantIds.length < r.capacity && r.occupantIds.some((o) => group.some((g) => g.id === o)));
              const empty = rooms.find((r) => r.occupantIds.length === 0);
              const any = rooms.find((r) => r.occupantIds.length < r.capacity);
              const target = sameFamily ?? empty ?? any;
              if (!target) break;
              target.occupantIds.push(t.id);
              count++;
            }
          }
          const trip = d.trips.find((x) => x.id === tripId);
          if (trip) log(d, "rooms_allocated", "trips", trip.code, `/admin/trips/${tripId}`);
        });
        return count === unplaced.length ? ok(count) : fail("notEnoughRooms");
      },

      saveHotel: (h, id) => {
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const x = d.hotels.find((y) => y.id === id);
            if (x) Object.assign(x, h);
            log(d, "hotel_updated", "hotels", h.name.en, "/admin/hotels");
          } else {
            outId = uid("h");
            d.hotels.push({ ...h, id: outId });
            log(d, "hotel_created", "hotels", h.name.en, "/admin/hotels");
          }
        });
        return outId;
      },

      saveFlight: (f, id) => {
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const x = d.flights.find((y) => y.id === id);
            if (x) Object.assign(x, f);
            log(d, "flight_updated", "flights", f.flightNo, "/admin/flights");
          } else {
            outId = uid("f");
            d.flights.push({ ...f, id: outId });
            log(d, "flight_created", "flights", f.flightNo, "/admin/flights");
          }
          // Keep trip ↔ flight links in sync
          if (f.tripId) {
            const trip = d.trips.find((t) => t.id === f.tripId);
            if (trip) {
              if (f.direction === "outbound") trip.outboundFlightId = outId;
              else trip.returnFlightId = outId;
            }
          }
        });
        return outId;
      },

      deleteFlight: (id) =>
        set((d) => {
          const f = d.flights.find((x) => x.id === id);
          d.flights = d.flights.filter((x) => x.id !== id);
          for (const t of d.trips) {
            if (t.outboundFlightId === id) t.outboundFlightId = undefined;
            if (t.returnFlightId === id) t.returnFlightId = undefined;
          }
          if (f) log(d, "flight_deleted", "flights", f.flightNo, "/admin/flights");
        }),

      saveTransport: (t, id) => {
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const x = d.transport.find((y) => y.id === id);
            if (x) Object.assign(x, t);
            log(d, "transport_updated", "transport", t.plate, "/admin/transport");
          } else {
            outId = uid("tp");
            d.transport.push({ ...t, id: outId });
            log(d, "transport_created", "transport", t.plate, "/admin/transport");
          }
        });
        return outId;
      },

      deleteTransport: (id) =>
        set((d) => {
          const t = d.transport.find((x) => x.id === id);
          d.transport = d.transport.filter((x) => x.id !== id);
          if (t) log(d, "transport_deleted", "transport", t.plate, "/admin/transport");
        }),

      // ---------------- Finance ----------------
      recordPayment: (input) => {
        const s = get();
        const b = s.bookings.find((x) => x.id === input.bookingId);
        if (!b) return fail("notFound");
        if (!(input.amount > 0)) return fail("amountPositive");
        const m = bookingMoney(s, b);
        if (input.kind === "refund") {
          if (input.amount > m.paid) return fail("refundExceedsPaid");
        } else {
          if (b.status === "cancelled") return fail("bookingCancelled");
          if (input.amount > m.remaining - m.pending) return fail("exceedsBalance");
        }
        let id = "";
        set((d) => {
          d.counters.receipt += 1;
          id = uid("pay");
          const p: Payment = {
            id, receiptNo: `RC-${d.counters.receipt}`, bookingId: b.id, customerId: b.customerId,
            amount: Math.round(input.amount), date: input.date, method: input.method, kind: input.kind,
            status: input.status, txRef: input.txRef || `${input.method === "cash" ? "CASH" : "TRX"}-${d.counters.receipt}`,
            recordedBy: currentActor(), note: input.note,
          };
          d.payments.unshift(p);
          const bk = d.bookings.find((x) => x.id === b.id)!;
          if (p.status === "completed") {
            timeline(bk, p.kind === "refund" ? "refund_recorded" : "payment_recorded", { amount: p.amount, kind: p.kind });
            notify(d, { type: "payment_recorded", audience: "customer", customerId: b.customerId, params: { ref: b.ref, amount: p.amount }, link: "/portal/payments" });
          } else {
            timeline(bk, "payment_pending", { amount: p.amount });
          }
          notify(d, { type: "payment_recorded", audience: "staff", params: { ref: b.ref, amount: p.amount }, link: `/admin/bookings/${b.id}` });
          log(d, p.kind === "refund" ? "refund_recorded" : "payment_recorded", "payments", `${p.receiptNo} · ${b.ref}`, `/admin/bookings/${b.id}`);
        });
        return ok(id);
      },

      setPaymentStatus: (id, status) =>
        set((d) => {
          const p = d.payments.find((x) => x.id === id);
          if (!p) return;
          p.status = status;
          const bk = d.bookings.find((x) => x.id === p.bookingId);
          if (bk && status === "completed") {
            timeline(bk, "payment_recorded", { amount: p.amount, kind: p.kind });
            notify(d, { type: "payment_recorded", audience: "customer", customerId: p.customerId, params: { ref: bk.ref, amount: p.amount }, link: "/portal/payments" });
          }
          log(d, status === "completed" ? "payment_confirmed" : "payment_failed", "payments", p.receiptNo, bk ? `/admin/bookings/${bk.id}` : undefined);
        }),

      saveExpense: (e, id) => {
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const x = d.expenses.find((y) => y.id === id);
            if (x) Object.assign(x, e);
            log(d, "expense_updated", "expenses", e.vendor, "/admin/expenses");
          } else {
            outId = uid("ex");
            d.expenses.unshift({ ...e, id: outId, recordedBy: currentActor() });
            log(d, "expense_created", "expenses", e.vendor, "/admin/expenses");
          }
        });
        return outId;
      },

      deleteExpense: (id) =>
        set((d) => {
          const e = d.expenses.find((x) => x.id === id);
          d.expenses = d.expenses.filter((x) => x.id !== id);
          if (e) log(d, "expense_deleted", "expenses", e.vendor, "/admin/expenses");
        }),

      // ---------------- Admin ----------------
      saveEmployee: (e, id) => {
        const email = e.email.trim().toLowerCase();
        if (get().employees.some((x) => x.email.toLowerCase() === email && x.id !== id)) return fail("emailExists");
        let outId = id ?? "";
        set((d) => {
          if (id) {
            const x = d.employees.find((y) => y.id === id);
            if (x) Object.assign(x, e);
            log(d, "employee_updated", "employees", e.nameEn, "/admin/employees");
          } else {
            outId = uid("e");
            d.employees.push({ ...e, id: outId });
            log(d, "employee_created", "employees", e.nameEn, "/admin/employees");
          }
        });
        return ok(outId);
      },

      updateSettings: (patch) =>
        set((d) => {
          Object.assign(d.settings, patch);
          log(d, "settings_updated", "settings", "—", "/admin/settings");
        }),

      togglePermission: (role, perm) =>
        set((d) => {
          if (role === "super_admin") return; // always full access
          const list = d.settings.rolePermissions[role];
          d.settings.rolePermissions[role] = list.includes(perm) ? list.filter((p) => p !== perm) : [...list, perm];
          log(d, "permissions_updated", "employees", role, "/admin/employees");
        }),

      resetPermissions: () =>
        set((d) => {
          d.settings.rolePermissions = structuredClone(DEFAULT_ROLE_PERMISSIONS);
        }),

      // ---------------- Notifications ----------------
      markRead: (id) =>
        set((d) => {
          const n = d.notifications.find((x) => x.id === id);
          if (n) n.read = true;
        }),

      markAllRead: (audience, customerId) =>
        set((d) => {
          for (const n of d.notifications) {
            if (n.audience === audience && (audience === "staff" || n.customerId === customerId)) n.read = true;
          }
        }),
    })),
    {
      name: "silkroad-demo-data",
      version: DATA_VERSION,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => dataOnly(s),
      migrate: () => ({ ...EMPTY, seededAt: "" }) as unknown as Store,
    }
  )
);
