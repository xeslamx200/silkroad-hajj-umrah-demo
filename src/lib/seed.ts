// ------------------------------------------------------------------
// Deterministic demo dataset. Everything here is FICTIONAL.
// Historical dates are generated relative to the day the data is
// seeded; package seasons follow the 2026–2027 Hijri calendar.
// ------------------------------------------------------------------
import type {
  ActivityLog, AppNotification, Booking, BookingStatus, Customer, CustomerType, DocType, DocumentRecord,
  Employee, Expense, ExpenseCategory, Flight, Payment, PaymentKind, PaymentMethod, Relation, Room, RoomType,
  Settings, TimelineEvent, TransportRun, TravelPackage, Traveler, Trip,
} from "./types";
import { DEFAULT_ROLE_PERMISSIONS } from "./permissions";
import { CITIES, FAMILY, FEMALE, HOTELS, MALE, PHOTOS, hajjItinerary, umrahItinerary } from "./seed-content";
import { addDays, isoDate, monthLabel, parseDate, todayIso } from "./utils";
import { bookingGross, packageReturnDate, type DemoData } from "./business";

export const DATA_VERSION = 4;

// ---------------- PRNG ----------------
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  currency: "EGP",
  arabicDigits: false,
  companyPhone: "+20 2 2401 5500",
  companyWhatsapp: "+20 100 555 0199",
  companyEmail: "info@silkroad.demo",
  companyAddress: {
    ar: "42 شارع عباس العقاد، مدينة نصر، القاهرة",
    en: "42 Abbas El-Akkad St., Nasr City, Cairo",
  },
  licenseNo: "DEMO-0000",
  depositPercent: 25,
  almostFullThreshold: 80,
  requireDocsForConfirm: true,
  requireDepositForConfirm: true,
  cancellation: {
    fullRefundDays: 45,
    fullRefundPercent: 90,
    partialRefundDays: 15,
    partialRefundPercent: 50,
    lateRefundPercent: 0,
  },
  passportMinValidityMonths: 6,
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
};

export const EMPLOYEES: Employee[] = [
  { id: "e1", nameAr: "كريم منصور", nameEn: "Karim Mansour", email: "admin@silkroad.demo", phone: "+20 100 555 0101", role: "super_admin", title: { ar: "المدير العام", en: "General Manager" }, active: true, joinedAt: "2019-03-01", canLogin: true },
  { id: "e2", nameAr: "هالة فوزي", nameEn: "Hala Fawzy", email: "manager@silkroad.demo", phone: "+20 100 555 0102", role: "manager", title: { ar: "مديرة المبيعات والعمليات", en: "Sales & Operations Manager" }, active: true, joinedAt: "2020-01-12", canLogin: true },
  { id: "e3", nameAr: "عمر سعيد", nameEn: "Omar Saeed", email: "sales@silkroad.demo", phone: "+20 100 555 0103", role: "sales", title: { ar: "مسؤول مبيعات أول", en: "Senior Sales Agent" }, active: true, joinedAt: "2021-06-20", canLogin: true },
  { id: "e4", nameAr: "منى عادل", nameEn: "Mona Adel", email: "mona.adel@silkroad.demo", phone: "+20 100 555 0104", role: "sales", title: { ar: "مسؤولة مبيعات", en: "Sales Agent" }, active: true, joinedAt: "2023-02-05", canLogin: false },
  { id: "e5", nameAr: "ياسر حمدي", nameEn: "Yasser Hamdy", email: "finance@silkroad.demo", phone: "+20 100 555 0105", role: "accountant", title: { ar: "رئيس الحسابات", en: "Chief Accountant" }, active: true, joinedAt: "2019-09-15", canLogin: true },
  { id: "e6", nameAr: "طارق إبراهيم", nameEn: "Tarek Ibrahim", email: "operations@silkroad.demo", phone: "+20 100 555 0106", role: "operations", title: { ar: "مسؤول العمليات", en: "Operations Officer" }, active: true, joinedAt: "2020-11-01", canLogin: true },
  { id: "e7", nameAr: "الشيخ محمود عبدالباقي", nameEn: "Sheikh Mahmoud Abdelbaky", email: "m.abdelbaky@silkroad.demo", phone: "+20 100 555 0107", role: "operations", title: { ar: "مرشد ديني ومشرف رحلات", en: "Religious Guide & Trip Supervisor" }, active: true, joinedAt: "2018-04-10", canLogin: false },
  { id: "e8", nameAr: "نور حسن", nameEn: "Nour Hassan", email: "documents@silkroad.demo", phone: "+20 100 555 0108", role: "documents", title: { ar: "مسؤولة المستندات", en: "Documents Officer" }, active: true, joinedAt: "2022-08-22", canLogin: true },
];

export const DEMO_CUSTOMER_EMAIL = "customer@silkroad.demo";
export const DEMO_PASSWORD = "Demo@123";

type PkgSeed = Omit<TravelPackage, "itinerary" | "createdAt" | "updatedAt"> & { ramadan?: boolean };

const UMRAH_ECON_INC = ["visa", "flights", "hotels", "breakfast", "transport", "ziyarat", "guide", "insurance", "zamzam"];
const UMRAH_PREM_INC = ["visa", "flights", "hotels", "halfBoard", "transport", "ziyarat", "guide", "supervisor", "insurance", "zamzam", "simCard"];
const UMRAH_VIP_INC = ["visa", "flights", "hotels", "fullBoard", "privateTransport", "ziyarat", "guide", "supervisor", "insurance", "zamzam", "simCard", "lounge"];
const HAJJ_INC = ["visa", "flights", "hotels", "fullBoard", "transport", "mashaer", "ziyarat", "guide", "supervisor", "insurance", "zamzam", "ihramKit"];
const HAJJ_VIP_INC = ["visa", "flights", "hotels", "fullBoard", "privateTransport", "vipTents", "ziyarat", "guide", "supervisor", "insurance", "zamzam", "ihramKit", "lounge", "simCard"];

const PACKAGES: PkgSeed[] = [
  {
    id: "p1", code: "UM-ECO-10", name: { ar: "عمرة اقتصادية – 10 أيام", en: "Umrah Economy — 10 Days" },
    type: "umrah", category: "regular_umrah", tier: "economy", publish: "published", featured: true, durationDays: 10,
    departures: [{ id: "d1a", date: "2026-12-17", seats: 45 }, { id: "d1b", date: "2027-01-14", seats: 45 }],
    makkahHotelId: "h4", madinahHotelId: "h7", makkahNights: 5, madinahNights: 4,
    airline: "Nile Air", departureAirport: "CAI", arrivalAirport: "JED", returnAirport: "MED",
    prices: { double: 62500, triple: 56900, quad: 52500 }, image: PHOTOS.kaabaDay, gallery: [PHOTOS.kaabaDay, PHOTOS.madinahAerial, PHOTOS.ramadanMinarets],
    summary: { ar: "برنامج عمرة متكامل بسعر مناسب، مع فنادق مريحة قريبة من الحرمين ومرشد ديني مرافق طوال الرحلة.", en: "A complete, great-value Umrah program with comfortable hotels near both Harams and a religious guide throughout." },
    included: UMRAH_ECON_INC, excluded: ["lunch", "personalExpenses", "extraBaggage", "laundry"],
  },
  {
    id: "p2", code: "UM-PRM-14", name: { ar: "عمرة مميزة – 14 يوماً", en: "Umrah Premium — 14 Days" },
    type: "umrah", category: "regular_umrah", tier: "premium", publish: "published", featured: true, durationDays: 14,
    departures: [{ id: "d2a", date: "2026-12-10", seats: 24 }, { id: "d2b", date: "2027-01-22", seats: 30 }],
    makkahHotelId: "h3", madinahHotelId: "h6", makkahNights: 7, madinahNights: 6,
    airline: "EgyptAir", departureAirport: "CAI", arrivalAirport: "JED", returnAirport: "MED",
    prices: { double: 112000, triple: 101500, quad: 94000 }, image: PHOTOS.haramWide, gallery: [PHOTOS.haramWide, PHOTOS.umbrellas, PHOTOS.kaabaDay],
    summary: { ar: "إقامة أطول في رحاب الحرمين بفنادق 4 نجوم، مع وجبتين يومياً ومشرف من الشركة طوال الرحلة.", en: "A longer stay in the two holy cities in 4-star hotels, with two daily meals and a company supervisor throughout." },
    included: UMRAH_PREM_INC, excluded: ["lunch", "personalExpenses", "extraBaggage"],
  },
  {
    id: "p3", code: "RM-STD-15", name: { ar: "عمرة رمضان – 15 يوماً", en: "Ramadan Umrah — 15 Days" },
    type: "umrah", category: "ramadan_umrah", tier: "premium", publish: "published", featured: true, durationDays: 15, ramadan: true,
    departures: [{ id: "d3a", date: "2027-02-22", seats: 40 }],
    makkahHotelId: "h3", madinahHotelId: "h8", makkahNights: 9, madinahNights: 5,
    airline: "Saudia", departureAirport: "CAI", arrivalAirport: "JED", returnAirport: "MED",
    prices: { double: 108000, triple: 96000, quad: 88000 }, image: PHOTOS.ramadanCourtyard, gallery: [PHOTOS.ramadanCourtyard, PHOTOS.tawafNight, PHOTOS.nabawiNight],
    summary: { ar: "اقضِ العشر الأواخر من رمضان في مكة المكرمة، مع إفطار وسحور يومي وإقامة قريبة من المسجد الحرام.", en: "Spend the last ten nights of Ramadan in Makkah, with daily iftar and suhoor and a stay close to Masjid Al-Haram." },
    included: [...UMRAH_PREM_INC.filter((x) => x !== "halfBoard"), "halfBoard"], excluded: ["personalExpenses", "extraBaggage", "laundry"],
  },
  {
    id: "p4", code: "RM-VIP-20", name: { ar: "عمرة رمضان VIP – 20 يوماً", en: "Ramadan VIP Umrah — 20 Days" },
    type: "umrah", category: "ramadan_umrah", tier: "vip", publish: "published", featured: true, durationDays: 20, ramadan: true,
    departures: [{ id: "d4a", date: "2027-02-17", seats: 25 }],
    makkahHotelId: "h1", madinahHotelId: "h5", makkahNights: 13, madinahNights: 6,
    airline: "Saudia", departureAirport: "CAI", arrivalAirport: "JED", returnAirport: "MED",
    prices: { double: 225000, triple: 198000, quad: 185000 }, image: PHOTOS.ramadanMinarets, gallery: [PHOTOS.ramadanMinarets, PHOTOS.clockTower, PHOTOS.nabawiNight],
    summary: { ar: "تجربة رمضانية فاخرة في فنادق 5 نجوم على بُعد خطوات من الحرمين، مع تنقلات خاصة وخدمة كبار الزوار.", en: "A luxury Ramadan experience in 5-star hotels steps from both Harams, with private transfers and VIP service." },
    included: UMRAH_VIP_INC, excluded: ["personalExpenses", "laundry"],
  },
  {
    id: "p5", code: "HJ-ECO-21", name: { ar: "حج اقتصادي 1448هـ", en: "Hajj Economy Package 1448H" },
    type: "hajj", category: "hajj", tier: "economy", publish: "published", featured: true, durationDays: 21,
    departures: [{ id: "d5a", date: "2027-05-04", seats: 50 }],
    makkahHotelId: "h4", madinahHotelId: "h7", makkahNights: 14, madinahNights: 6,
    airline: "EgyptAir", departureAirport: "CAI", arrivalAirport: "MED", returnAirport: "JED",
    prices: { double: 445000, triple: 410000, quad: 385000 }, image: PHOTOS.kaabaHajj, gallery: [PHOTOS.kaabaHajj, PHOTOS.madinahAerial, PHOTOS.haramWide],
    summary: { ar: "برنامج حج متكامل بتكلفة مدروسة، يشمل مخيمات المشاعر والتنقلات والإرشاد الديني طوال المناسك.", en: "A complete, carefully priced Hajj program including Mashaer camps, transfers and religious guidance throughout the rites." },
    included: HAJJ_INC, excluded: ["sacrifice", "personalExpenses", "extraBaggage", "laundry"],
  },
  {
    id: "p6", code: "HJ-PRM-18", name: { ar: "حج مميز 1448هـ", en: "Hajj Premium Package 1448H" },
    type: "hajj", category: "hajj", tier: "premium", publish: "published", featured: true, durationDays: 18,
    departures: [{ id: "d6a", date: "2027-05-07", seats: 40 }],
    makkahHotelId: "h2", madinahHotelId: "h6", makkahNights: 12, madinahNights: 5,
    airline: "EgyptAir", departureAirport: "CAI", arrivalAirport: "MED", returnAirport: "JED",
    prices: { double: 610000, triple: 555000, quad: 520000 }, image: PHOTOS.tawafNight, gallery: [PHOTOS.tawafNight, PHOTOS.umbrellas, PHOTOS.kaabaHajj],
    summary: { ar: "حج بفندق 5 نجوم قريب من الحرم، ومخيمات مجهزة في منى وعرفات، ومشرف ومرشد ديني مخصصان للمجموعة.", en: "Hajj with a 5-star hotel near the Haram, equipped camps in Mina and Arafat, and a dedicated supervisor and guide." },
    included: HAJJ_INC, excluded: ["sacrifice", "personalExpenses", "extraBaggage"],
  },
  {
    id: "p7", code: "HJ-VIP-14", name: { ar: "حج VIP 1448هـ", en: "Hajj VIP Package 1448H" },
    type: "hajj", category: "hajj", tier: "vip", publish: "published", featured: true, durationDays: 14,
    departures: [{ id: "d7a", date: "2027-05-09", seats: 20 }],
    makkahHotelId: "h1", madinahHotelId: "h5", makkahNights: 9, madinahNights: 4,
    airline: "Saudia", departureAirport: "CAI", arrivalAirport: "MED", returnAirport: "JED",
    prices: { double: 920000, triple: 835000, quad: 780000 }, image: PHOTOS.clockTower, gallery: [PHOTOS.clockTower, PHOTOS.nabawiNight, PHOTOS.tawafNight],
    summary: { ar: "أعلى مستويات الراحة: فنادق مطلة على الحرمين، مخيمات VIP مكيفة، تنقلات خاصة وخدمة شخصية على مدار الساعة.", en: "The highest level of comfort: Haram-view hotels, air-conditioned VIP camps, private transfers and round-the-clock personal service." },
    included: HAJJ_VIP_INC, excluded: ["sacrifice", "personalExpenses"],
  },
  {
    id: "p8", code: "UM-MID-07", name: { ar: "عمرة إجازة نصف العام – 7 أيام", en: "Mid-Year Break Umrah — 7 Days" },
    type: "umrah", category: "regular_umrah", tier: "economy", publish: "draft", featured: false, durationDays: 7,
    departures: [{ id: "d8a", date: "2027-01-29", seats: 40 }],
    makkahHotelId: "h4", madinahHotelId: "h8", makkahNights: 4, madinahNights: 2,
    airline: "Nile Air", departureAirport: "CAI", arrivalAirport: "JED", returnAirport: "MED",
    prices: { double: 54000, triple: 49500, quad: 46000 }, image: PHOTOS.umbrellas, gallery: [PHOTOS.umbrellas, PHOTOS.kaabaDay],
    summary: { ar: "رحلة قصيرة تناسب إجازة منتصف العام الدراسي للعائلات.", en: "A short trip designed around the mid-year school break for families." },
    included: UMRAH_ECON_INC, excluded: ["lunch", "personalExpenses", "extraBaggage"],
  },
  {
    id: "p9", code: "UM-AUT-10", name: { ar: "عمرة الخريف 2026 – 10 أيام", en: "Autumn Umrah 2026 — 10 Days" },
    type: "umrah", category: "regular_umrah", tier: "economy", publish: "archived", featured: false, durationDays: 10,
    departures: [{ id: "d9a", date: "2026-10-08", seats: 40 }],
    makkahHotelId: "h3", madinahHotelId: "h7", makkahNights: 5, madinahNights: 4,
    airline: "Nile Air", departureAirport: "CAI", arrivalAirport: "JED", returnAirport: "MED",
    prices: { double: 58000, triple: 53000, quad: 49000 }, image: PHOTOS.nabawiNight, gallery: [PHOTOS.nabawiNight, PHOTOS.kaabaDay],
    summary: { ar: "برنامج عمرة الخريف (منتهٍ).", en: "Autumn Umrah program (completed)." },
    included: UMRAH_ECON_INC, excluded: ["lunch", "personalExpenses"],
  },
  {
    id: "p10", code: "HJ-PRM-1447", name: { ar: "حج مميز 1447هـ", en: "Hajj Premium Package 1447H" },
    type: "hajj", category: "hajj", tier: "premium", publish: "archived", featured: false, durationDays: 18,
    departures: [{ id: "d10a", date: "2026-05-17", seats: 30 }],
    makkahHotelId: "h2", madinahHotelId: "h6", makkahNights: 12, madinahNights: 5,
    airline: "EgyptAir", departureAirport: "CAI", arrivalAirport: "MED", returnAirport: "JED",
    prices: { double: 575000, triple: 528000, quad: 495000 }, image: PHOTOS.kaabaHajj, gallery: [PHOTOS.kaabaHajj, PHOTOS.umbrellas],
    summary: { ar: "برنامج حج موسم 1447هـ (منتهٍ).", en: "Hajj season 1447H program (completed)." },
    included: HAJJ_INC, excluded: ["sacrifice", "personalExpenses"],
  },
];

// Booking plan: [packageId, departure, travelers, status, isDemoCustomer?]
type Plan = [string, string, number, BookingStatus, boolean?];
const BOOKING_PLAN: Plan[] = [
  // Hajj 1447 (past)
  ["p10", "2026-05-17", 5, "completed"], ["p10", "2026-05-17", 4, "completed"], ["p10", "2026-05-17", 6, "completed"], ["p10", "2026-05-17", 3, "completed"],
  // Autumn Umrah 2026 (past)
  ["p9", "2026-10-08", 6, "completed"], ["p9", "2026-10-08", 5, "completed", true], ["p9", "2026-10-08", 4, "completed"], ["p9", "2026-10-08", 7, "completed"],
  // Umrah Premium — Dec 10 (fills all 24 seats)
  ["p2", "2026-12-10", 6, "confirmed"], ["p2", "2026-12-10", 5, "confirmed"], ["p2", "2026-12-10", 4, "confirmed"], ["p2", "2026-12-10", 5, "confirmed"], ["p2", "2026-12-10", 4, "waiting_payment"],
  // Umrah Economy — Dec 17
  ["p1", "2026-12-17", 5, "confirmed"], ["p1", "2026-12-17", 6, "confirmed"], ["p1", "2026-12-17", 4, "waiting_documents"], ["p1", "2026-12-17", 5, "waiting_payment"],
  // Umrah Economy — Jan 14
  ["p1", "2027-01-14", 4, "under_review"], ["p1", "2027-01-14", 3, "new"], ["p1", "2027-01-14", 5, "waiting_documents"],
  // Umrah Premium — Jan 22
  ["p2", "2027-01-22", 4, "confirmed"], ["p2", "2027-01-22", 3, "waiting_documents"],
  // Ramadan VIP — Feb 17 (almost full)
  ["p4", "2027-02-17", 6, "confirmed"], ["p4", "2027-02-17", 5, "confirmed"], ["p4", "2027-02-17", 6, "confirmed"], ["p4", "2027-02-17", 4, "waiting_documents", true],
  // Ramadan Umrah — Feb 22
  ["p3", "2027-02-22", 5, "confirmed"], ["p3", "2027-02-22", 6, "confirmed"], ["p3", "2027-02-22", 4, "waiting_payment"], ["p3", "2027-02-22", 3, "cancelled"],
  // Hajj Economy
  ["p5", "2027-05-04", 4, "under_review"], ["p5", "2027-05-04", 5, "waiting_documents"],
  // Hajj Premium
  ["p6", "2027-05-07", 5, "confirmed"], ["p6", "2027-05-07", 4, "waiting_payment"],
  // Hajj VIP (almost full)
  ["p7", "2027-05-09", 6, "confirmed"], ["p7", "2027-05-09", 6, "confirmed"], ["p7", "2027-05-09", 5, "waiting_payment"],
  // Fresh website requests
  ["p3", "2027-02-22", 2, "new"], ["p6", "2027-05-07", 2, "new"],
];

export function generateSeed(): DemoData {
  const r = mulberry32(20261128);
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  const chance = (p: number) => r() < p;
  const today = todayIso();
  const nowMs = Date.now();
  const ts = (date: string, h = int(9, 20), m = int(0, 59)) => {
    const d = parseDate(date);
    d.setHours(h, m, int(0, 59));
    // Never produce timestamps in the future
    return new Date(Math.min(d.getTime(), nowMs - int(5, 90) * 60000)).toISOString();
  };
  const minDate = (a: string, b: string) => (a < b ? a : b);
  const dateBetween = (from: string, to: string) => {
    const a = parseDate(from).getTime();
    const b = parseDate(to).getTime();
    if (b <= a) return to < from ? to : from;
    return isoDate(new Date(a + r() * (b - a)));
  };

  const employees = EMPLOYEES.map((e) => ({ ...e }));
  const salesIds = ["e3", "e4"];
  const hotels = HOTELS.map((h) => ({ ...h }));

  const packages: TravelPackage[] = PACKAGES.map((p) => {
    const { ramadan, ...rest } = p;
    const itinerary = p.type === "hajj" ? hajjItinerary(p.madinahNights, p.makkahNights) : umrahItinerary(p.makkahNights, p.madinahNights, ramadan);
    const created = p.publish === "archived" ? addDays(p.departures[0].date, -200) : addDays(today, -int(40, 120));
    return { ...rest, itinerary, createdAt: ts(created), updatedAt: ts(addDays(today, -int(1, 30))) };
  });

  // ---------------- People ----------------
  const usedNames = new Set<string>();
  const person = (gender: "male" | "female", family?: [string, string], father?: [string, string]) => {
    for (let i = 0; i < 50; i++) {
      const first = pick(gender === "male" ? MALE : FEMALE);
      const fa = father ?? pick(MALE);
      const fam = family ?? pick(FAMILY);
      if (first[1] === fa[1]) continue;
      const en = `${first[1]} ${fa[1]} ${fam[1]}`;
      if (usedNames.has(en)) continue;
      usedNames.add(en);
      return { ar: `${first[0]} ${fa[0]} ${fam[0]}`, en, first, fam };
    }
    const first = pick(gender === "male" ? MALE : FEMALE);
    const fam = family ?? pick(FAMILY);
    return { ar: `${first[0]} ${fam[0]}`, en: `${first[1]} ${fam[1]}`, first, fam };
  };
  const phone = () => `+20 1${pick(["0", "1", "2", "5"])}${int(0, 9)} ${int(100, 999)} ${int(1000, 9999)}`;
  const passportNo = () => `A${int(10000000, 39999999)}`;
  const nationalId = (dob: string) => {
    const [y, m, d] = dob.split("-");
    const century = Number(y) >= 2000 ? "3" : "2";
    return `${century}${y.slice(2)}${m}${d}${String(int(1, 35)).padStart(2, "0")}${int(1000, 9999)}${int(1, 9)}`;
  };
  const dobFor = (minAge: number, maxAge: number) => {
    const age = int(minAge, maxAge);
    return isoDate(new Date(new Date().getFullYear() - age, int(0, 11), int(1, 28)));
  };
  const passportExpiry = () => addDays(today, int(420, 2900));

  const customers: Customer[] = [];
  let custSeq = 1000;
  const makeCustomer = (opts: { demo?: boolean; regDate?: string; type?: CustomerType } = {}): Customer => {
    const gender: "male" | "female" = opts.demo ? "male" : chance(0.74) ? "male" : "female";
    const n = opts.demo
      ? { ar: "أحمد محمود السيد", en: "Ahmed Mahmoud El-Sayed", first: MALE[0], fam: FAMILY[0] }
      : person(gender);
    if (opts.demo) usedNames.add(n.en);
    const city = pick(CITIES);
    const dob = opts.demo ? "1978-04-12" : dobFor(28, 68);
    const reg = opts.regDate ?? addDays(today, -int(5, 720));
    custSeq++;
    const emailUser = `${n.first[1].toLowerCase()}.${n.fam[1].toLowerCase().replace(/[^a-z]/g, "")}${int(1, 99)}`;
    return {
      id: `c${custSeq}`,
      code: `CU-${custSeq}`,
      nameAr: n.ar,
      nameEn: n.en,
      phone: phone(),
      email: opts.demo ? DEMO_CUSTOMER_EMAIL : `${emailUser}@example.com`,
      nationality: chance(0.94) || opts.demo ? "EG" : pick(["SD", "JO", "LY", "PS"]),
      dob,
      gender,
      nationalId: nationalId(dob),
      passportNo: passportNo(),
      passportExpiry: passportExpiry(),
      address: `${int(3, 140)} ${pick(city.streets)}`,
      city: city.key,
      type: opts.type ?? (opts.demo ? "family" : pick<CustomerType>(["individual", "individual", "family", "family", "family", "corporate", "vip"])),
      source: opts.demo ? "website" : pick(["website", "website", "office", "phone", "referral", "social"] as const),
      registeredAt: ts(reg),
      assignedTo: pick(salesIds),
      notes: [],
      communications: [],
    };
  };

  // Demo customer + booking customers (some repeat customers)
  const demoCustomer = makeCustomer({ demo: true, regDate: addDays(today, -260) });
  customers.push(demoCustomer);
  const bookingCustomerPool: Customer[] = [];
  for (let i = 0; i < 34; i++) {
    const c = makeCustomer({ regDate: addDays(today, -int(60, 640)) });
    customers.push(c);
    bookingCustomerPool.push(c);
  }
  // Leads / prospects without bookings yet
  while (customers.length < 120) customers.push(makeCustomer());

  // ---------------- Bookings & travelers ----------------
  const bookings: Booking[] = [];
  const travelers: Traveler[] = [];
  const payments: Payment[] = [];
  const documents: DocumentRecord[] = [];
  const activity: ActivityLog[] = [];
  const notifications: AppNotification[] = [];
  let bookingSeq = 140;
  let receiptSeq = 5300;
  const repeaters = bookingCustomerPool.slice(0, 5); // each books twice
  let poolIdx = 5;

  const relationsFor = (n: number, mainGender: "male" | "female"): Relation[] => {
    const out: Relation[] = ["self"];
    const options: Relation[] = ["spouse", "son", "daughter", "mother", "father", "brother", "sister", "relative", "son", "daughter"];
    for (let i = 1; i < n; i++) {
      if (i === 1) out.push(mainGender === "male" ? "spouse" : chance(0.5) ? "spouse" : "son");
      else out.push(pick(options.slice(1)));
    }
    return out;
  };

  const addTimeline = (b: Booking, at: string, type: string, actor: string, params?: TimelineEvent["params"]) => {
    b.timeline.push({ id: `tl${b.timeline.length + 1}${b.id}`, at, type, actor, params });
  };

  BOOKING_PLAN.forEach((plan, idx) => {
    const [pkgId, depDate, count, status, isDemo] = plan;
    const pkg = packages.find((p) => p.id === pkgId)!;
    let customer: Customer;
    if (isDemo) customer = demoCustomer;
    else if (idx % 7 === 3 && repeaters.length) {
      customer = repeaters.shift()!;
      repeaters.push(customer);
    }
    else customer = bookingCustomerPool[poolIdx++ % bookingCustomerPool.length];

    const ret = packageReturnDate(pkg, depDate);
    const isPast = ret < today;
    const created = status === "new"
      ? addDays(today, -int(0, 2))
      : isPast
        ? dateBetween(addDays(depDate, -170), addDays(depDate, -35))
        : dateBetween(addDays(today, -150), minDate(addDays(today, -4), addDays(depDate, -20)));
    const roomType: RoomType = count >= 4 ? (chance(0.6) ? "quad" : "triple") : count === 3 ? "triple" : "double";
    bookingSeq++;
    const source = status === "new" ? "website" : pick(["website", "office", "phone", "office"] as const);
    const assigned = status === "new" && source === "website" ? undefined : customer.assignedTo ?? pick(salesIds);
    const b: Booking = {
      id: `b${bookingSeq}`,
      ref: `SR-${created.slice(2, 4)}${created.slice(5, 7)}-${bookingSeq}`,
      customerId: customer.id,
      packageId: pkg.id,
      departureDate: depDate,
      roomType,
      pricePerPerson: pkg.prices[roomType],
      discount: chance(0.2) && status !== "new" ? Math.round(pkg.prices[roomType] * 0.03 / 100) * 100 * count : 0,
      status,
      assignedTo: assigned,
      source,
      createdAt: ts(created),
      updatedAt: ts(created),
      notes: [],
      timeline: [],
      specialRequests: chance(0.25) ? pick(["غرف متجاورة للعائلة", "Wheelchair assistance at the airport", "وجبات خاصة لمريض سكري", "Ground floor room if possible"]) : undefined,
    };
    addTimeline(b, b.createdAt, "created", source === "website" ? "customer" : assigned ?? "e2", { source });
    if (assigned) addTimeline(b, ts(addDays(created, 0)), "assigned", "e2", { employee: assigned });

    // Travelers
    const rels = relationsFor(count, customer.gender);
    const fam: [string, string] = [customer.nameAr.split(" ").slice(-1)[0], customer.nameEn.split(" ").slice(-1)[0]];
    const custFirst: [string, string] = [customer.nameAr.split(" ")[0], customer.nameEn.split(" ")[0]];
    rels.forEach((rel, i) => {
      let nameAr: string, nameEn: string, gender: "male" | "female", dob: string;
      if (rel === "self") {
        nameAr = customer.nameAr; nameEn = customer.nameEn; gender = customer.gender; dob = customer.dob;
      } else {
        gender = rel === "spouse" ? (customer.gender === "male" ? "female" : "male")
          : ["son", "father", "brother"].includes(rel) ? "male"
          : ["daughter", "mother", "sister"].includes(rel) ? "female" : chance(0.5) ? "male" : "female";
        const childLike = rel === "son" || rel === "daughter";
        const n = childLike ? person(gender, fam, custFirst) : person(gender);
        nameAr = n.ar; nameEn = n.en;
        dob = childLike ? dobFor(8, 26) : rel === "father" || rel === "mother" ? dobFor(62, 80) : dobFor(25, 65);
      }
      const travelStatus = status === "cancelled" ? "cancelled" : status === "completed" ? "returned" : status === "confirmed" ? "ready" : "registered";
      // A few passports expire too close to the trip (business check demo)
      const expiry = rel === "self" ? customer.passportExpiry
        : chance(0.05) && !isPast ? addDays(ret, int(20, 120)) : passportExpiry();
      travelers.push({
        id: `t${b.id.slice(1)}${i + 1}`,
        bookingId: b.id,
        customerId: customer.id,
        nameAr, nameEn, dob, gender,
        nationality: rel === "self" ? customer.nationality : "EG",
        passportNo: rel === "self" ? customer.passportNo : passportNo(),
        passportExpiry: expiry,
        nationalId: nationalId(dob),
        relation: rel,
        specialNeeds: chance(0.08) ? pick(["كرسي متحرك", "Wheelchair", "Diabetic meals", "مرافق لكبار السن"]) : "",
        verified: status === "confirmed" || status === "completed" || (status === "waiting_payment" && chance(0.7)),
        travelStatus,
      });
    });
    const bTravelers = travelers.filter((t) => t.bookingId === b.id);
    const gross = bookingGross(b, bTravelers.length);

    // ---------------- Payments ----------------
    const deposit = Math.ceil((gross * 0.3) / 1000) * 1000;
    const payWindowEnd = minDate(today, addDays(depDate, -3));
    const method = (): PaymentMethod => pick(["bank_transfer", "bank_transfer", "cash", "card", "wallet"]);
    const pay = (amount: number, kind: PaymentKind, date: string, pstatus: Payment["status"] = "completed") => {
      receiptSeq++;
      const m = method();
      const p: Payment = {
        id: `pay${receiptSeq}`, receiptNo: `RC-${receiptSeq}`, bookingId: b.id, customerId: customer.id,
        amount: Math.round(amount), date, method: m, kind, status: pstatus,
        txRef: m === "cash" ? `CASH-${receiptSeq}` : `${m === "card" ? "POS" : m === "wallet" ? "WLT" : "TRF"}-${int(100000, 999999)}`,
        recordedBy: "e5",
      };
      payments.push(p);
      if (pstatus === "completed") addTimeline(b, ts(date), kind === "refund" ? "refund_recorded" : "payment_recorded", "e5", { amount: p.amount, kind });
      return p;
    };
    const d1 = dateBetween(created, minDate(addDays(created, 6), payWindowEnd));
    if (status === "completed" || (status === "confirmed" && chance(0.55))) {
      pay(deposit, "deposit", d1);
      const rest = gross - deposit;
      const parts = gross > 400000 ? 3 : 2;
      let last = d1;
      for (let k = 1; k <= parts; k++) {
        last = dateBetween(addDays(last, 5), minDate(addDays(last, 50), payWindowEnd));
        pay(k === parts ? rest - Math.floor(rest / parts) * (parts - 1) : Math.floor(rest / parts), "installment", last);
      }
    } else if (status === "confirmed") {
      pay(deposit, "deposit", d1);
      const d2 = dateBetween(addDays(d1, 7), minDate(addDays(d1, 40), payWindowEnd));
      pay(Math.round((gross - deposit) * 0.4 / 100) * 100, "installment", d2);
    } else if (status === "waiting_documents" || status === "under_review") {
      if (chance(0.8) || isDemo) pay(deposit, "deposit", d1);
    } else if (status === "waiting_payment") {
      if (chance(0.5)) pay(deposit, "deposit", d1, "pending");
      else pay(Math.round(gross * 0.1 / 100) * 100, "deposit", d1);
    } else if (status === "cancelled") {
      pay(deposit, "deposit", d1);
    }

    // ---------------- Documents ----------------
    const docStatusPlan = (type: DocType): DocumentRecord["status"] | "missing" => {
      if (status === "completed" || status === "confirmed" || status === "waiting_payment") return "approved";
      if (status === "new") return "missing";
      if (status === "cancelled") return chance(0.5) ? "approved" : "missing";
      if (status === "under_review") return pick(["uploaded", "under_review", "missing"] as const);
      // waiting_documents
      if (type === "passport") return pick(["approved", "under_review", "missing", "rejected"] as const);
      return pick(["approved", "uploaded", "missing"] as const);
    };
    for (const t of bTravelers) {
      const types: DocType[] = t.nationality === "EG" ? ["passport", "photo", "national_id"] : ["passport", "photo"];
      for (const type of types) {
        let st = docStatusPlan(type);
        if (isDemo && status === "waiting_documents") {
          // Demo customer: show a realistic mix the presenter can act on
          st = t.relation === "self" ? "approved" : type === "photo" ? "missing" : t.relation === "spouse" && type === "passport" ? "rejected" : st === "missing" ? "uploaded" : st;
        }
        if (st === "missing") continue;
        const up = dateBetween(created, minDate(addDays(created, 20), today));
        const ext = type === "photo" ? "jpg" : pick(["jpg", "pdf"]);
        const doc: DocumentRecord = {
          id: `doc${documents.length + 1001}`,
          customerId: customer.id, travelerId: t.id, bookingId: b.id, type,
          fileName: `${type}_${t.nameEn.split(" ")[0].toLowerCase()}_${t.id}.${ext}`,
          fileSize: int(180, 2400) * 1024, mime: ext === "pdf" ? "application/pdf" : "image/jpeg",
          uploadedAt: ts(up), uploadedBy: chance(0.5) ? "customer" : assigned ?? "e3",
          status: st,
          expiryDate: type === "passport" ? t.passportExpiry : undefined,
        };
        if (st === "approved" || st === "rejected") {
          doc.reviewerId = "e8";
          doc.reviewedAt = ts(minDate(addDays(up, int(0, 3)), today));
        }
        if (st === "rejected") {
          doc.rejectionReason = pick([
            "الصورة غير واضحة، يرجى إعادة رفع نسخة بجودة أعلى",
            "The passport copy is cropped — all four corners must be visible",
            "صلاحية الجواز أقل من 6 أشهر من تاريخ العودة",
          ]);
        }
        documents.push(doc);
      }
      // Visas & tickets for confirmed trips that are close or completed
      if ((status === "completed" || (status === "confirmed" && depDate <= addDays(today, 30))) && t.nationality) {
        for (const type of ["visa", "ticket"] as DocType[]) {
          documents.push({
            id: `doc${documents.length + 1001}`, customerId: customer.id, travelerId: t.id, bookingId: b.id, type,
            fileName: `${type}_${t.id}.pdf`, fileSize: int(90, 400) * 1024, mime: "application/pdf",
            uploadedAt: ts(minDate(addDays(depDate, -int(5, 12)), today)), uploadedBy: "e6", status: "approved",
            reviewerId: "e8", reviewedAt: ts(minDate(addDays(depDate, -4), today)),
          });
        }
      }
    }

    // ---------------- Status history ----------------
    const path: Record<BookingStatus, BookingStatus[]> = {
      new: [],
      under_review: ["under_review"],
      waiting_documents: ["under_review", "waiting_documents"],
      waiting_payment: ["under_review", "waiting_payment"],
      confirmed: ["under_review", "confirmed"],
      completed: ["under_review", "confirmed", "completed"],
      cancelled: ["under_review", "waiting_payment", "cancelled"],
    };
    let prev: BookingStatus = "new";
    let at = created;
    for (const s of path[status]) {
      at = s === "completed" ? minDate(addDays(ret, 1), today) : dateBetween(at, minDate(addDays(at, 10), today));
      addTimeline(b, ts(at), "status_changed", s === "completed" ? "system" : assigned ?? "e2", { from: prev, to: s });
      prev = s;
    }
    if (status === "cancelled") {
      const paid = payments.filter((p) => p.bookingId === b.id && p.status === "completed").reduce((s2, p) => s2 + p.amount, 0);
      const refund = Math.round(paid * 0.9);
      const cAt = minDate(addDays(at, 1), today);
      b.cancellation = { at: ts(cAt), reason: "ظروف صحية طارئة لأحد المسافرين", by: "e2", refundAmount: refund, feeRetained: paid - refund };
      if (refund > 0) pay(refund, "refund", cAt);
    }
    b.timeline.sort((a, c) => a.at.localeCompare(c.at));
    b.updatedAt = b.timeline[b.timeline.length - 1].at;

    if (chance(0.45) && status !== "new") {
      b.notes.push({
        id: `n${b.id}`, at: ts(dateBetween(created, today)), authorId: assigned ?? "e2",
        text: pick([
          "العميل يفضل التواصل عبر واتساب بعد الساعة 5 مساءً.",
          "Customer asked about upgrading to a Haram-view room — quote sent.",
          "تم الاتفاق على سداد المتبقي على قسطين.",
          "Elderly traveler in group — request wheelchair at JED.",
          "طلب العميل فاتورة باسم الشركة.",
        ]),
      });
    }
    bookings.push(b);
  });

  // Customer notes & communications
  for (const c of customers) {
    const hasBooking = bookings.some((b) => b.customerId === c.id);
    const n = hasBooking ? int(1, 4) : int(0, 2);
    for (let i = 0; i < n; i++) {
      const at = ts(dateBetween(c.registeredAt.slice(0, 10), today));
      c.communications.push({
        id: `cm${c.id}${i}`, at, channel: pick(["call", "whatsapp", "whatsapp", "email", "visit"] as const),
        direction: pick(["in", "out"] as const), employeeId: c.assignedTo ?? "e3",
        summary: pick([
          "استفسار عن أسعار عمرة رمضان والمواعيد المتاحة",
          "Sent the Hajj 1448 brochure and price list",
          "متابعة سداد القسط الثاني",
          "Confirmed passport copies were received",
          "استفسار عن إمكانية الغرف المتجاورة",
          "Follow-up call — customer comparing Premium vs VIP",
        ]),
      });
    }
    c.communications.sort((a, b) => b.at.localeCompare(a.at));
    if (chance(0.2)) {
      c.notes.push({ id: `cn${c.id}`, at: ts(dateBetween(c.registeredAt.slice(0, 10), today)), authorId: c.assignedTo ?? "e3", text: pick(["عميل مهتم بالحج العام القادم", "Prefers morning flights", "Referred by an existing customer", "يرغب في عرض خاص للمجموعات"]) });
    }
  }

  // ---------------- Trips, rooms, flights, transport ----------------
  const tripDefs: [string, string, string, Trip["status"], string][] = [
    ["p10", "2026-05-17", "TR-1447-HJ", "completed", "e7"],
    ["p9", "2026-10-08", "TR-2610-UM", "completed", "e7"],
    ["p2", "2026-12-10", "TR-2612-UP", "ready", "e7"],
    ["p1", "2026-12-17", "TR-2612-UE", "preparing", "e6"],
    ["p2", "2027-01-22", "TR-2701-UP", "planning", "e6"],
    ["p4", "2027-02-17", "TR-2702-RV", "preparing", "e7"],
    ["p3", "2027-02-22", "TR-2702-RU", "planning", "e6"],
    ["p7", "2027-05-09", "TR-2705-HV", "planning", "e7"],
  ];
  const trips: Trip[] = [];
  const rooms: Room[] = [];
  const flights: Flight[] = [];
  const transport: TransportRun[] = [];
  const flightPlan: Record<string, [string, string, string]> = {
    "Nile Air": ["NP", "Nile Air", "23kg × 2"],
    EgyptAir: ["MS", "EgyptAir", "23kg × 2"],
    Saudia: ["SV", "Saudia", "23kg × 2"],
  };
  tripDefs.forEach(([pkgId, dep, code, status, sup], i) => {
    const pkg = packages.find((p) => p.id === pkgId)!;
    const depSeats = pkg.departures.find((x) => x.date === dep)!.seats;
    const trip: Trip = {
      id: `tr${i + 1}`, code, name: { ar: `${pkg.name.ar} – ${monthLabel(dep).ar}`, en: `${pkg.name.en} – ${monthLabel(dep).en}` },
      packageId: pkg.id, departureDate: dep, returnDate: packageReturnDate(pkg, dep), capacity: depSeats,
      status, supervisorId: sup, makkahHotelId: pkg.makkahHotelId, madinahHotelId: pkg.madinahHotelId,
      notes: i === 2 ? "التجمع في صالة 3 بمطار القاهرة قبل الإقلاع بأربع ساعات. توزيع حقائب الإحرام في المطار." : "",
      createdAt: ts(addDays(dep, -60)),
    };
    trips.push(trip);
    // Assign travelers of confirmed/completed bookings
    const tripBookings = bookings.filter((b) => b.packageId === pkgId && b.departureDate === dep && (b.status === "confirmed" || b.status === "completed"));
    for (const b of tripBookings) {
      b.tripId = trip.id;
      for (const t of travelers.filter((x) => x.bookingId === b.id)) t.tripId = trip.id;
    }
    // Flights (first six trips)
    if (i < 6) {
      const [codeP, airline, bag] = flightPlan[pkg.airline];
      const outNo = `${codeP} ${int(300, 699)}`;
      const retNo = `${codeP} ${int(300, 699)}`;
      const outDep = `${dep}T${String(int(2, 14)).padStart(2, "0")}:${pick(["05", "20", "35", "50"])}:00`;
      const outArr = new Date(parseDate(dep).getTime());
      outArr.setHours(Number(outDep.slice(11, 13)) + 2, Number(outDep.slice(14, 16)) + 25);
      const retDate = trip.returnDate;
      const retDep = `${retDate}T${String(int(9, 20)).padStart(2, "0")}:${pick(["00", "15", "40"])}:00`;
      const retArr = new Date(parseDate(retDate).getTime());
      retArr.setHours(Number(retDep.slice(11, 13)) + 2, Number(retDep.slice(14, 16)) + 20);
      flights.push({
        id: `f${i * 2 + 1}`, airline, flightNo: outNo, from: pkg.departureAirport, to: pkg.arrivalAirport,
        departAt: outDep, arriveAt: outArr.toISOString().slice(0, 19), direction: "outbound", tripId: trip.id,
        seats: depSeats, cabin: pkg.tier === "vip" ? "business" : "economy", pnr: `${String.fromCharCode(65 + int(0, 25))}${int(10000, 99999)}`, baggage: bag,
      });
      flights.push({
        id: `f${i * 2 + 2}`, airline, flightNo: retNo, from: pkg.returnAirport, to: pkg.departureAirport,
        departAt: retDep, arriveAt: retArr.toISOString().slice(0, 19), direction: "return", tripId: trip.id,
        seats: depSeats, cabin: pkg.tier === "vip" ? "business" : "economy", pnr: `${String.fromCharCode(65 + int(0, 25))}${int(10000, 99999)}`, baggage: bag,
      });
      trip.outboundFlightId = `f${i * 2 + 1}`;
      trip.returnFlightId = `f${i * 2 + 2}`;
    }
    // Rooms: full allocation for past/ready trips, Makkah-only partial for preparing ones
    if (i <= 3 || i === 5) {
      const hotelsFor = i === 3 || i === 5 ? [pkg.makkahHotelId] : [pkg.makkahHotelId, pkg.madinahHotelId];
      hotelsFor.forEach((hid, hIdx) => {
        let roomNo = hIdx === 0 ? 1201 : 801;
        for (const b of tripBookings) {
          const ts2 = travelers.filter((x) => x.bookingId === b.id);
          const cap = b.roomType === "double" ? 2 : b.roomType === "triple" ? 3 : 4;
          const assignAll = !(i === 3 || i === 5) || chance(0.5);
          for (let k = 0; k < ts2.length; k += cap) {
            rooms.push({
              id: `rm${rooms.length + 1}`, tripId: trip.id, hotelId: hid, roomNo: String(roomNo++), type: b.roomType, capacity: cap,
              occupantIds: assignAll ? ts2.slice(k, k + cap).map((x) => x.id) : [],
            });
          }
        }
      });
    }
    // Ground transport for the first four trips
    if (i < 4) {
      const vehicles = ["Mercedes Tourismo", "MAN Lion's Coach", "Setra ComfortClass", "Toyota HiAce (VIP)"];
      const drivers = [["سالم العتيبي", "Salem Al-Otaibi"], ["فهد الحربي", "Fahd Al-Harbi"], ["ماجد الزهراني", "Majed Al-Zahrani"], ["عبدالله القحطاني", "Abdullah Al-Qahtani"]];
      const legs: [string, string, number][] = pkg.type === "hajj"
        ? [["مطار المدينة ← فندق المدينة", "MED Airport → Madinah hotel", 0], ["المدينة ← مكة (عبر الميقات)", "Madinah → Makkah (via Miqat)", pkg.madinahNights], ["مكة ← منى (يوم التروية)", "Makkah → Mina (Tarwiyah)", pkg.madinahNights + 4], ["فندق مكة ← مطار جدة", "Makkah hotel → JED Airport", pkg.durationDays - 1]]
        : [["مطار جدة ← فندق مكة", "JED Airport → Makkah hotel", 0], ["مزارات مكة", "Makkah Ziyarat tour", pkg.makkahNights - 1], ["مكة ← المدينة", "Makkah → Madinah", pkg.makkahNights], ["فندق المدينة ← مطار المدينة", "Madinah hotel → MED Airport", pkg.durationDays - 1]];
      legs.forEach(([ar, en, off], k) => {
        const drv = drivers[(i + k) % drivers.length];
        const when = addDays(dep, off);
        transport.push({
          id: `tp${transport.length + 1}`, vehicle: vehicles[(i + k) % 3], plate: `${pick(["أ ب ج", "د ر س", "ط ع ك"])} ${int(1000, 9999)}`,
          capacity: 49, driverName: `${drv[0]} | ${drv[1]}`, driverPhone: `+966 5${int(0, 9)} ${int(100, 999)} ${int(1000, 9999)}`,
          route: { ar, en }, departAt: `${when}T${String(int(7, 21)).padStart(2, "0")}:00:00`, tripId: trip.id,
          status: when < today ? "completed" : "scheduled",
        });
      });
    }
  });

  // ---------------- Expenses ----------------
  const expenses: Expense[] = [];
  const addExpense = (category: ExpenseCategory, amount: number, date: string, vendor: string, description: string, extra: Partial<Expense> = {}) => {
    expenses.push({ id: `ex${expenses.length + 1}`, category, amount: Math.round(amount / 100) * 100, date, vendor, description, method: category === "operational" ? "cash" : "bank_transfer", recordedBy: "e5", ...extra });
  };
  for (const trip of trips) {
    const pkg = packages.find((p) => p.id === trip.packageId)!;
    const tb = bookings.filter((b) => b.tripId === trip.id);
    const revenue = tb.reduce((s, b) => s + bookingGross(b, travelers.filter((t) => t.bookingId === b.id).length), 0) || pkg.prices.quad * 15;
    const done = trip.returnDate < today;
    const factor = done ? 1 : trip.departureDate < addDays(today, 45) ? 0.75 : 0.45;
    const mh = hotels.find((h) => h.id === pkg.makkahHotelId)!;
    const md = hotels.find((h) => h.id === pkg.madinahHotelId)!;
    const exDate = (offset: number) => minDate(addDays(trip.departureDate, offset), addDays(today, -int(1, 10)));
    addExpense("hotel", revenue * 0.36 * factor, exDate(-30), mh.name.en, `Room block — ${mh.name.en} (${trip.code})`, { tripId: trip.id, packageId: pkg.id });
    addExpense("hotel", revenue * 0.16 * factor, exDate(-28), md.name.en, `Room block — ${md.name.en} (${trip.code})`, { tripId: trip.id, packageId: pkg.id });
    addExpense("airline", revenue * 0.24 * factor, exDate(-40), pkg.airline, `Group tickets ${pkg.departureAirport}–${pkg.arrivalAirport} (${trip.code})`, { tripId: trip.id, packageId: pkg.id });
    if (done || factor >= 0.6) addExpense("transport", revenue * 0.05, exDate(-10), "Al Rahma Transport Co.", `Coach transfers (${trip.code})`, { tripId: trip.id, packageId: pkg.id });
  }
  // Monthly operating costs for the past 12 months
  for (let m = 11; m >= 0; m--) {
    const d = new Date();
    const date = isoDate(new Date(d.getFullYear(), d.getMonth() - m, Math.min(5, d.getDate())));
    if (date > today) continue;
    addExpense("operational", 68000 + int(0, 8000), date, "Office rent & utilities", "Monthly office rent, utilities and internet");
    if (m % 2 === 0) addExpense("marketing", 35000 + int(0, 25000), addDays(date, 8) > today ? date : addDays(date, 8), pick(["Meta Ads", "Google Ads", "Al-Ahram print ad"]), "Seasonal campaign");
  }
  while (expenses.length < 40) addExpense("other", int(4, 20) * 1000, addDays(today, -int(5, 300)), "Miscellaneous", pick(["Printing brochures", "Ihram kits stock", "Courier for passports", "Bank charges"]));

  // ---------------- Notifications & activity ----------------
  const custName = (id: string) => customers.find((c) => c.id === id)!;
  const recent = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const b of recent.filter((x) => x.status === "new")) {
    notifications.push({ id: `nt${notifications.length + 1}`, type: "booking_new", at: b.createdAt, read: false, audience: "staff", params: { ref: b.ref, name: custName(b.customerId).nameEn, nameAr: custName(b.customerId).nameAr }, link: `/admin/bookings/${b.id}` });
  }
  for (const p of [...payments].filter((x) => x.kind !== "refund").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)) {
    const b = bookings.find((x) => x.id === p.bookingId)!;
    notifications.push({ id: `nt${notifications.length + 1}`, type: "payment_recorded", at: ts(p.date), read: chance(0.6), audience: "staff", params: { ref: b.ref, amount: p.amount }, link: `/admin/bookings/${b.id}` });
  }
  for (const b of bookings.filter((x) => x.status === "waiting_payment").slice(0, 2)) {
    notifications.push({ id: `nt${notifications.length + 1}`, type: "payment_overdue", at: ts(addDays(today, -1)), read: false, audience: "staff", params: { ref: b.ref }, link: `/admin/bookings/${b.id}` });
  }
  for (const b of bookings.filter((x) => x.status === "waiting_documents").slice(0, 3)) {
    notifications.push({ id: `nt${notifications.length + 1}`, type: "documents_missing", at: ts(addDays(today, -int(0, 3))), read: chance(0.3), audience: "staff", params: { ref: b.ref }, link: `/admin/bookings/${b.id}` });
  }
  const nextTrip = trips.filter((t) => t.departureDate >= today).sort((a, b) => a.departureDate.localeCompare(b.departureDate))[0];
  if (nextTrip) notifications.push({ id: `nt${notifications.length + 1}`, type: "departure_upcoming", at: ts(addDays(today, 0), 8, 0), read: false, audience: "staff", params: { code: nextTrip.code, date: nextTrip.departureDate }, link: `/admin/trips/${nextTrip.id}` });
  const soon = travelers.filter((t) => t.travelStatus !== "returned" && t.travelStatus !== "cancelled" && t.passportExpiry < addDays(today, 365)).slice(0, 3);
  for (const t of soon) notifications.push({ id: `nt${notifications.length + 1}`, type: "passport_expiry", at: ts(addDays(today, -int(0, 4))), read: false, audience: "staff", params: { name: t.nameEn, nameAr: t.nameAr, date: t.passportExpiry }, link: `/admin/travelers?q=${encodeURIComponent(t.passportNo)}` });
  for (const d of documents.filter((x) => x.status === "uploaded").slice(0, 3)) {
    const t = travelers.find((x) => x.id === d.travelerId)!;
    notifications.push({ id: `nt${notifications.length + 1}`, type: "document_uploaded", at: d.uploadedAt, read: false, audience: "staff", params: { name: t.nameEn, nameAr: t.nameAr, doc: d.type }, link: `/admin/documents` });
  }
  // Customer-facing notifications for the demo customer
  const demoBookings = bookings.filter((b) => b.customerId === demoCustomer.id);
  for (const b of demoBookings) {
    if (b.status === "waiting_documents") {
      notifications.push({ id: `nt${notifications.length + 1}`, type: "documents_missing", at: ts(addDays(today, -1)), read: false, audience: "customer", customerId: demoCustomer.id, params: { ref: b.ref }, link: `/portal/documents` });
      notifications.push({ id: `nt${notifications.length + 1}`, type: "document_rejected", at: ts(addDays(today, -2)), read: false, audience: "customer", customerId: demoCustomer.id, params: { ref: b.ref, doc: "passport" }, link: `/portal/documents` });
    }
    const lastPay = payments.filter((p) => p.bookingId === b.id && p.status === "completed").sort((a, c) => c.date.localeCompare(a.date))[0];
    if (lastPay) notifications.push({ id: `nt${notifications.length + 1}`, type: "payment_recorded", at: ts(lastPay.date), read: true, audience: "customer", customerId: demoCustomer.id, params: { ref: b.ref, amount: lastPay.amount }, link: `/portal/payments` });
  }
  notifications.sort((a, b) => b.at.localeCompare(a.at));

  // Activity log derived from what happened recently
  for (const b of bookings) {
    for (const ev of b.timeline) {
      if (ev.at < addDays(today, -45)) continue;
      const action = ev.type === "created" ? "booking_created" : ev.type === "status_changed" ? "booking_status" : ev.type === "payment_recorded" ? "payment_recorded" : ev.type === "refund_recorded" ? "refund_recorded" : ev.type === "assigned" ? "booking_assigned" : null;
      if (!action) continue;
      activity.push({
        id: `ac${activity.length + 1}`, at: ev.at,
        actor: ev.actor === "customer" ? `customer:${b.customerId}` : ev.actor,
        action, module: action.startsWith("payment") || action.startsWith("refund") ? "payments" : "bookings",
        recordRef: b.ref, link: `/admin/bookings/${b.id}`,
      });
    }
  }
  for (const d of documents.filter((x) => x.reviewedAt && x.reviewedAt > addDays(today, -30))) {
    activity.push({ id: `ac${activity.length + 1}`, at: d.reviewedAt!, actor: d.reviewerId!, action: d.status === "approved" ? "document_approved" : "document_rejected", module: "documents", recordRef: d.fileName, link: `/admin/documents` });
  }
  activity.sort((a, b) => b.at.localeCompare(a.at));

  return {
    version: DATA_VERSION,
    seededAt: new Date().toISOString(),
    settings: structuredClone(DEFAULT_SETTINGS),
    employees, hotels, packages, customers, bookings, travelers, documents, payments, expenses,
    trips, rooms, flights, transport, notifications, activity: activity.slice(0, 120),
    counters: { booking: bookingSeq, customer: custSeq, receipt: receiptSeq, trip: trips.length, pkg: packages.length },
  };
}
