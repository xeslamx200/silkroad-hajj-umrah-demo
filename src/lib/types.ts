// ------------------------------------------------------------------
// Silk Road — domain model
// All records are fictional demo data persisted in the browser.
// ------------------------------------------------------------------

export type Locale = "ar" | "en";
export type L10n = { ar: string; en: string };

export type Role =
  | "super_admin"
  | "manager"
  | "sales"
  | "accountant"
  | "operations"
  | "documents";

export type Permission =
  | "overview.view"
  | "bookings.view"
  | "bookings.manage"
  | "bookings.cancel"
  | "customers.view"
  | "customers.manage"
  | "travelers.view"
  | "travelers.manage"
  | "packages.view"
  | "packages.manage"
  | "trips.view"
  | "trips.manage"
  | "hotels.view"
  | "hotels.manage"
  | "flights.view"
  | "flights.manage"
  | "transport.view"
  | "transport.manage"
  | "documents.view"
  | "documents.review"
  | "payments.view"
  | "payments.manage"
  | "expenses.view"
  | "expenses.manage"
  | "reports.view"
  | "employees.view"
  | "employees.manage"
  | "settings.manage"
  | "activity.view";

export interface Employee {
  id: string;
  nameAr: string;
  nameEn: string;
  email: string;
  phone: string;
  role: Role;
  title: L10n;
  active: boolean;
  joinedAt: string;
  /** Login is only possible for accounts flagged as demo logins */
  canLogin: boolean;
}

// ---------------- Hotels ----------------
export type City = "makkah" | "madinah";
export type RoomType = "double" | "triple" | "quad";

export interface HotelRoomType {
  type: RoomType;
  capacity: number;
  count: number;
  pricePerNight: number;
}

export interface Hotel {
  id: string;
  name: L10n;
  city: City;
  stars: number;
  address: L10n;
  distanceM: number;
  rooms: HotelRoomType[];
  phone: string;
  email: string;
  image: string;
  gallery: string[];
  amenities: string[];
  active: boolean;
}

// ---------------- Packages ----------------
export type PackageType = "hajj" | "umrah";
export type PackageCategory = "hajj" | "ramadan_umrah" | "regular_umrah";
export type PackageTier = "economy" | "premium" | "vip";
export type PackagePublishState = "draft" | "published" | "archived";
/** Displayed status — combines publish state with live seat availability */
export type PackageStatus =
  | "draft"
  | "available"
  | "almost_full"
  | "fully_booked"
  | "archived";

export interface Departure {
  id: string;
  date: string; // ISO date (yyyy-mm-dd)
  seats: number;
}

export interface ItineraryDay {
  day: number;
  toDay?: number;
  title: L10n;
  description: L10n;
}

export interface TravelPackage {
  id: string;
  code: string;
  name: L10n;
  type: PackageType;
  category: PackageCategory;
  tier: PackageTier;
  publish: PackagePublishState;
  featured: boolean;
  durationDays: number;
  departures: Departure[];
  makkahHotelId: string;
  madinahHotelId: string;
  makkahNights: number;
  madinahNights: number;
  airline: string;
  departureAirport: string;
  arrivalAirport: string;
  returnAirport: string;
  prices: Record<RoomType, number>; // per person
  image: string;
  gallery: string[];
  summary: L10n;
  itinerary: ItineraryDay[];
  included: string[]; // service keys
  excluded: string[]; // service keys
  itineraryPdf?: { name: string; size: number };
  createdAt: string;
  updatedAt: string;
}

// ---------------- Customers ----------------
export type CustomerType = "individual" | "family" | "corporate" | "vip";

export interface Note {
  id: string;
  at: string;
  authorId: string; // employee id
  text: string;
}

export type CommChannel = "call" | "whatsapp" | "email" | "visit" | "sms";
export interface Communication {
  id: string;
  at: string;
  channel: CommChannel;
  direction: "in" | "out";
  summary: string;
  employeeId: string;
}

export interface Customer {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  phone: string;
  email: string;
  nationality: string; // ISO country code
  dob: string;
  gender: "male" | "female";
  nationalId: string;
  passportNo: string;
  passportExpiry: string;
  address: string;
  city: string;
  type: CustomerType;
  source: "website" | "office" | "phone" | "referral" | "social";
  registeredAt: string;
  assignedTo?: string;
  notes: Note[];
  communications: Communication[];
}

// ---------------- Bookings ----------------
export type BookingStatus =
  | "new"
  | "under_review"
  | "waiting_documents"
  | "waiting_payment"
  | "confirmed"
  | "cancelled"
  | "completed";

export interface TimelineEvent {
  id: string;
  at: string;
  /** Translation key under timeline.* */
  type: string;
  actor: string; // employee id, "customer", or "system"
  params?: Record<string, string | number>;
}

export interface Booking {
  id: string;
  ref: string;
  customerId: string;
  packageId: string;
  departureDate: string;
  roomType: RoomType;
  pricePerPerson: number;
  discount: number;
  status: BookingStatus;
  assignedTo?: string;
  tripId?: string;
  source: "website" | "office" | "phone" | "portal";
  createdAt: string;
  updatedAt: string;
  notes: Note[];
  timeline: TimelineEvent[];
  specialRequests?: string;
  cancellation?: {
    at: string;
    reason: string;
    by: string;
    refundAmount: number;
    feeRetained: number;
  };
}

// ---------------- Travelers ----------------
export type Relation =
  | "self"
  | "spouse"
  | "son"
  | "daughter"
  | "father"
  | "mother"
  | "brother"
  | "sister"
  | "relative"
  | "friend";

export type TravelStatus =
  | "registered"
  | "ready"
  | "traveling"
  | "returned"
  | "cancelled";

export interface Traveler {
  id: string;
  bookingId: string;
  customerId: string;
  nameEn: string;
  nameAr: string;
  dob: string;
  gender: "male" | "female";
  nationality: string;
  passportNo: string;
  passportExpiry: string;
  nationalId: string;
  relation: Relation;
  tripId?: string;
  specialNeeds: string;
  verified: boolean;
  travelStatus: TravelStatus;
}

// ---------------- Documents ----------------
export type DocType =
  | "passport"
  | "national_id"
  | "photo"
  | "visa"
  | "ticket"
  | "booking_confirmation"
  | "receipt"
  | "other";

export type DocStatus =
  | "missing"
  | "uploaded"
  | "under_review"
  | "approved"
  | "rejected";

export interface DocumentRecord {
  id: string;
  customerId: string;
  travelerId?: string;
  bookingId?: string;
  type: DocType;
  fileName: string;
  fileSize: number;
  mime: string;
  /** Small previews only — large files keep metadata (demo storage limits) */
  dataUrl?: string;
  uploadedAt: string;
  uploadedBy: string; // employee id or "customer"
  status: Exclude<DocStatus, "missing">;
  reviewerId?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  notes?: string;
  expiryDate?: string;
}

// ---------------- Payments & finance ----------------
export type PaymentMethod = "cash" | "bank_transfer" | "card" | "wallet";
export type PaymentKind = "deposit" | "installment" | "full" | "refund";
export type PaymentStatus = "completed" | "pending" | "failed";

export interface Payment {
  id: string;
  receiptNo: string;
  bookingId: string;
  customerId: string;
  amount: number; // always positive; refunds identified by kind
  date: string;
  method: PaymentMethod;
  kind: PaymentKind;
  status: PaymentStatus;
  txRef: string;
  recordedBy: string;
  note?: string;
}

export type ExpenseCategory =
  | "hotel"
  | "airline"
  | "transport"
  | "operational"
  | "marketing"
  | "other";

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  vendor: string;
  description: string;
  packageId?: string;
  tripId?: string;
  method: PaymentMethod;
  recordedBy: string;
}

// ---------------- Operations ----------------
export type TripStatus =
  | "planning"
  | "preparing"
  | "ready"
  | "in_progress"
  | "returned"
  | "completed";

export interface Trip {
  id: string;
  code: string;
  name: L10n;
  packageId: string;
  departureDate: string;
  returnDate: string;
  capacity: number;
  status: TripStatus;
  supervisorId?: string;
  outboundFlightId?: string;
  returnFlightId?: string;
  makkahHotelId: string;
  madinahHotelId: string;
  notes: string;
  createdAt: string;
}

export interface Room {
  id: string;
  tripId: string;
  hotelId: string;
  roomNo: string;
  type: RoomType;
  capacity: number;
  occupantIds: string[]; // traveler ids
}

export interface Flight {
  id: string;
  airline: string;
  flightNo: string;
  from: string; // IATA
  to: string;
  departAt: string; // ISO datetime
  arriveAt: string;
  direction: "outbound" | "return";
  tripId?: string;
  seats: number;
  cabin: "economy" | "business";
  pnr: string;
  baggage: string;
}

export interface TransportRun {
  id: string;
  vehicle: string;
  plate: string;
  capacity: number;
  driverName: string;
  driverPhone: string;
  route: L10n;
  departAt: string;
  tripId?: string;
  status: "scheduled" | "completed" | "cancelled";
}

// ---------------- Notifications & activity ----------------
export type NotificationType =
  | "booking_new"
  | "payment_recorded"
  | "payment_overdue"
  | "documents_missing"
  | "document_approved"
  | "document_rejected"
  | "document_uploaded"
  | "departure_upcoming"
  | "passport_expiry"
  | "booking_status";

export interface AppNotification {
  id: string;
  type: NotificationType;
  at: string;
  read: boolean;
  audience: "staff" | "customer";
  customerId?: string;
  params: Record<string, string | number>;
  link?: string;
}

export interface ActivityLog {
  id: string;
  at: string;
  actor: string; // employee id | "customer:<id>" | "system"
  action: string; // translation key under activity.*
  module: string; // translation key under modules.*
  recordRef: string;
  link?: string;
}

// ---------------- Settings ----------------
export interface Settings {
  currency: string;
  arabicDigits: boolean;
  companyPhone: string;
  companyWhatsapp: string;
  companyEmail: string;
  companyAddress: L10n;
  licenseNo: string;
  depositPercent: number;
  almostFullThreshold: number; // percentage of seats booked
  requireDocsForConfirm: boolean;
  requireDepositForConfirm: boolean;
  cancellation: {
    fullRefundDays: number; // ≥ this many days before departure
    fullRefundPercent: number;
    partialRefundDays: number;
    partialRefundPercent: number;
    lateRefundPercent: number;
  };
  passportMinValidityMonths: number;
  rolePermissions: Record<Role, Permission[]>;
}

export type Session =
  | { kind: "staff"; employeeId: string }
  | { kind: "customer"; customerId: string };
