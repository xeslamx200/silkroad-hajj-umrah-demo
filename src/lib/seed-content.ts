// Static reference content used by the seed generator: names, hotels,
// package templates and itineraries. All people and records are fictional.
import type { Hotel, ItineraryDay, L10n } from "./types";

export const MALE: [string, string][] = [
  ["أحمد", "Ahmed"], ["محمد", "Mohamed"], ["محمود", "Mahmoud"], ["مصطفى", "Mostafa"], ["حسن", "Hassan"],
  ["حسين", "Hussein"], ["علي", "Ali"], ["عمر", "Omar"], ["خالد", "Khaled"], ["إبراهيم", "Ibrahim"],
  ["يوسف", "Youssef"], ["طارق", "Tarek"], ["عمرو", "Amr"], ["هاني", "Hany"], ["شريف", "Sherif"],
  ["وليد", "Walid"], ["أشرف", "Ashraf"], ["عادل", "Adel"], ["سامح", "Sameh"], ["مجدي", "Magdy"],
  ["أيمن", "Ayman"], ["عصام", "Essam"], ["هشام", "Hesham"], ["كريم", "Karim"], ["رامي", "Ramy"],
  ["سعيد", "Saeed"], ["عبدالله", "Abdallah"], ["عبدالرحمن", "Abdelrahman"], ["جمال", "Gamal"], ["نبيل", "Nabil"],
  ["فتحي", "Fathy"], ["رضا", "Reda"], ["أسامة", "Osama"], ["ياسر", "Yasser"], ["حمدي", "Hamdy"],
];

export const FEMALE: [string, string][] = [
  ["فاطمة", "Fatma"], ["عائشة", "Aisha"], ["مريم", "Mariam"], ["نور", "Nour"], ["هبة", "Heba"],
  ["منى", "Mona"], ["أمل", "Amal"], ["رانيا", "Rania"], ["دينا", "Dina"], ["سارة", "Sara"],
  ["هدى", "Hoda"], ["سلمى", "Salma"], ["ياسمين", "Yasmin"], ["نادية", "Nadia"], ["سميرة", "Samira"],
  ["ليلى", "Laila"], ["زينب", "Zeinab"], ["خديجة", "Khadija"], ["أسماء", "Asmaa"], ["إيمان", "Eman"],
  ["شيماء", "Shaimaa"], ["ولاء", "Walaa"], ["حنان", "Hanan"], ["سعاد", "Soad"], ["نرمين", "Nermeen"],
  ["غادة", "Ghada"], ["ريم", "Reem"], ["نهى", "Noha"], ["عبير", "Abeer"], ["دعاء", "Doaa"],
];

export const FAMILY: [string, string][] = [
  ["السيد", "El-Sayed"], ["عبدالعزيز", "Abdelaziz"], ["منصور", "Mansour"], ["الشرقاوي", "El-Sharkawy"],
  ["فوزي", "Fawzy"], ["حامد", "Hamed"], ["صالح", "Saleh"], ["رجب", "Ragab"], ["شحاتة", "Shehata"],
  ["المصري", "El-Masry"], ["عبدالحميد", "Abdelhamid"], ["زكي", "Zaki"], ["سليمان", "Soliman"],
  ["فاروق", "Farouk"], ["مرسي", "Morsy"], ["عثمان", "Othman"], ["كامل", "Kamel"], ["بدوي", "Badawi"],
  ["النجار", "El-Naggar"], ["حلمي", "Helmy"], ["عبدالفتاح", "Abdelfattah"], ["عزت", "Ezzat"],
  ["خليل", "Khalil"], ["ناصر", "Nasser"], ["جابر", "Gaber"], ["رضوان", "Radwan"], ["حجازي", "Hegazy"],
  ["لطفي", "Lotfy"], ["توفيق", "Tawfik"], ["الشاذلي", "El-Shazly"],
];

export const CITIES: { key: string; ar: string; en: string; streets: string[] }[] = [
  { key: "cairo", ar: "القاهرة", en: "Cairo", streets: ["شارع عباس العقاد، مدينة نصر", "شارع الثورة، مصر الجديدة", "شارع مكرم عبيد، مدينة نصر", "شارع التسعين، التجمع الخامس", "شارع شبرا، شبرا"] },
  { key: "giza", ar: "الجيزة", en: "Giza", streets: ["شارع الهرم، الهرم", "شارع جامعة الدول، المهندسين", "شارع فيصل، فيصل", "شارع مراد، الجيزة"] },
  { key: "alexandria", ar: "الإسكندرية", en: "Alexandria", streets: ["طريق الحرية، سموحة", "شارع فؤاد، محطة الرمل", "طريق الجيش، سيدي بشر"] },
  { key: "mansoura", ar: "المنصورة", en: "Mansoura", streets: ["شارع الجمهورية، المنصورة", "شارع الجلاء، المنصورة"] },
  { key: "tanta", ar: "طنطا", en: "Tanta", streets: ["شارع البحر، طنطا", "شارع سعيد، طنطا"] },
  { key: "zagazig", ar: "الزقازيق", en: "Zagazig", streets: ["شارع فاروق، الزقازيق", "شارع الغشام، الزقازيق"] },
  { key: "assiut", ar: "أسيوط", en: "Assiut", streets: ["شارع الجمهورية، أسيوط", "شارع يسري راغب، أسيوط"] },
  { key: "ismailia", ar: "الإسماعيلية", en: "Ismailia", streets: ["شارع الثلاثيني، الإسماعيلية", "شارع شبين، الإسماعيلية"] },
];

const P = (f: string) => `/images/photos/${f}.jpg`;
export const PHOTOS = {
  tawafNight: P("makkah-tawaf-night"),
  haramWide: P("makkah-haram-wide"),
  kaabaDay: P("makkah-kaaba-day"),
  kaabaHajj: P("makkah-kaaba-hajj"),
  ramadanCourtyard: P("makkah-ramadan-courtyard"),
  ramadanMinarets: P("makkah-ramadan-minarets"),
  clockTower: P("makkah-clock-tower"),
  nabawiNight: P("madinah-nabawi-night"),
  madinahAerial: P("madinah-haram-aerial"),
  umbrellas: P("madinah-umbrellas"),
};

export const ALL_PHOTOS = Object.values(PHOTOS);

export const HOTELS: Hotel[] = [
  {
    id: "h1", name: { ar: "فندق قصر البيت", en: "Qasr Al Bait Hotel" }, city: "makkah", stars: 5,
    address: { ar: "طريق إبراهيم الخليل، المنطقة المركزية، مكة", en: "Ibrahim Al Khalil Rd, Central Area, Makkah" },
    distanceM: 120, phone: "+966 12 500 1101", email: "reservations@qasralbait.example",
    image: PHOTOS.clockTower, gallery: [PHOTOS.clockTower, PHOTOS.haramWide, PHOTOS.tawafNight],
    amenities: ["wifi", "restaurant", "haramView", "prayerHall", "elevators", "roomService", "accessible"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 40, pricePerNight: 1450 },
      { type: "triple", capacity: 3, count: 30, pricePerNight: 1750 },
      { type: "quad", capacity: 4, count: 20, pricePerNight: 2050 },
    ],
  },
  {
    id: "h2", name: { ar: "فندق صفوة الحرم", en: "Safwat Al Haram Hotel" }, city: "makkah", stars: 5,
    address: { ar: "شارع أجياد، المنطقة المركزية، مكة", en: "Ajyad St, Central Area, Makkah" },
    distanceM: 250, phone: "+966 12 500 2202", email: "booking@safwatalharam.example",
    image: PHOTOS.haramWide, gallery: [PHOTOS.haramWide, PHOTOS.kaabaDay, PHOTOS.ramadanCourtyard],
    amenities: ["wifi", "restaurant", "haramView", "prayerHall", "elevators", "roomService"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 50, pricePerNight: 1150 },
      { type: "triple", capacity: 3, count: 40, pricePerNight: 1380 },
      { type: "quad", capacity: 4, count: 30, pricePerNight: 1600 },
    ],
  },
  {
    id: "h3", name: { ar: "فندق أجياد الماسي", en: "Ajyad Al Masi Hotel" }, city: "makkah", stars: 4,
    address: { ar: "شارع أجياد السد، مكة", en: "Ajyad Al Sad St, Makkah" },
    distanceM: 450, phone: "+966 12 500 3303", email: "res@ajyadalmasi.example",
    image: PHOTOS.kaabaDay, gallery: [PHOTOS.kaabaDay, PHOTOS.ramadanMinarets],
    amenities: ["wifi", "restaurant", "shuttle", "prayerHall", "elevators"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 60, pricePerNight: 720 },
      { type: "triple", capacity: 3, count: 50, pricePerNight: 860 },
      { type: "quad", capacity: 4, count: 40, pricePerNight: 990 },
    ],
  },
  {
    id: "h4", name: { ar: "فندق روضة الكوثر", en: "Rawdat Al Kawthar Hotel" }, city: "makkah", stars: 3,
    address: { ar: "حي المسفلة، مكة", en: "Al Misfalah District, Makkah" },
    distanceM: 850, phone: "+966 12 500 4404", email: "info@rawdatalkawthar.example",
    image: PHOTOS.ramadanMinarets, gallery: [PHOTOS.ramadanMinarets, PHOTOS.kaabaDay],
    amenities: ["wifi", "shuttle", "prayerHall", "elevators"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 40, pricePerNight: 420 },
      { type: "triple", capacity: 3, count: 50, pricePerNight: 500 },
      { type: "quad", capacity: 4, count: 60, pricePerNight: 560 },
    ],
  },
  {
    id: "h5", name: { ar: "فندق نزل المدينة", en: "Nozol Al Madinah Hotel" }, city: "madinah", stars: 5,
    address: { ar: "المنطقة المركزية الشمالية، المدينة المنورة", en: "Northern Central Area, Madinah" },
    distanceM: 80, phone: "+966 14 600 1101", email: "reservations@nozolmadinah.example",
    image: PHOTOS.nabawiNight, gallery: [PHOTOS.nabawiNight, PHOTOS.umbrellas, PHOTOS.madinahAerial],
    amenities: ["wifi", "restaurant", "haramView", "prayerHall", "elevators", "roomService", "accessible"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 40, pricePerNight: 1250 },
      { type: "triple", capacity: 3, count: 30, pricePerNight: 1500 },
      { type: "quad", capacity: 4, count: 20, pricePerNight: 1750 },
    ],
  },
  {
    id: "h6", name: { ar: "فندق الأنصار الذهبي", en: "Al Ansar Golden Hotel" }, city: "madinah", stars: 4,
    address: { ar: "شارع الملك فهد، المنطقة المركزية، المدينة", en: "King Fahd Rd, Central Area, Madinah" },
    distanceM: 250, phone: "+966 14 600 2202", email: "booking@ansargolden.example",
    image: PHOTOS.umbrellas, gallery: [PHOTOS.umbrellas, PHOTOS.nabawiNight],
    amenities: ["wifi", "restaurant", "prayerHall", "elevators", "roomService"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 50, pricePerNight: 680 },
      { type: "triple", capacity: 3, count: 40, pricePerNight: 820 },
      { type: "quad", capacity: 4, count: 30, pricePerNight: 940 },
    ],
  },
  {
    id: "h7", name: { ar: "فندق حديقة طيبة", en: "Taibah Garden Hotel" }, city: "madinah", stars: 3,
    address: { ar: "شارع السلام، المدينة المنورة", en: "Al Salam St, Madinah" },
    distanceM: 600, phone: "+966 14 600 3303", email: "info@taibahgarden.example",
    image: PHOTOS.madinahAerial, gallery: [PHOTOS.madinahAerial, PHOTOS.umbrellas],
    amenities: ["wifi", "shuttle", "prayerHall", "elevators"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 40, pricePerNight: 360 },
      { type: "triple", capacity: 3, count: 50, pricePerNight: 430 },
      { type: "quad", capacity: 4, count: 60, pricePerNight: 490 },
    ],
  },
  {
    id: "h8", name: { ar: "فندق نور طيبة بلازا", en: "Noor Taibah Plaza" }, city: "madinah", stars: 4,
    address: { ar: "شارع أبي ذر الغفاري، المدينة المنورة", en: "Abu Dhar Al Ghifari St, Madinah" },
    distanceM: 380, phone: "+966 14 600 4404", email: "res@noortaibah.example",
    image: PHOTOS.nabawiNight, gallery: [PHOTOS.nabawiNight, PHOTOS.madinahAerial],
    amenities: ["wifi", "restaurant", "prayerHall", "elevators", "accessible"], active: true,
    rooms: [
      { type: "double", capacity: 2, count: 45, pricePerNight: 610 },
      { type: "triple", capacity: 3, count: 35, pricePerNight: 730 },
      { type: "quad", capacity: 4, count: 30, pricePerNight: 840 },
    ],
  },
];

// ---------------------------------------------------------------
// Itinerary builders
// ---------------------------------------------------------------
const L = (ar: string, en: string): L10n => ({ ar, en });

export function umrahItinerary(makkahNights: number, madinahNights: number, ramadan = false): ItineraryDay[] {
  const d1 = 1;
  const mkEnd = makkahNights; // last full day in Makkah
  const mdStart = makkahNights + 1;
  const last = makkahNights + madinahNights + 1;
  return [
    {
      day: d1,
      title: L("السفر وأداء العمرة", "Departure & performing Umrah"),
      description: L(
        "التجمع في المطار والسفر إلى جدة، ثم الانتقال بحافلات مكيفة إلى الفندق بمكة المكرمة، وأداء مناسك العمرة بصحبة المرشد الديني.",
        "Meet at the airport and fly to Jeddah, then transfer by air-conditioned coach to the Makkah hotel and perform Umrah with the religious guide."
      ),
    },
    {
      day: 2,
      toDay: Math.max(2, mkEnd - 1),
      title: L(ramadan ? "روحانيات رمضان في المسجد الحرام" : "العبادة في المسجد الحرام", ramadan ? "Ramadan nights at Masjid Al-Haram" : "Worship at Masjid Al-Haram"),
      description: L(
        ramadan
          ? "أيام مفتوحة للصلاة والتراويح والقيام والاعتكاف في المسجد الحرام، مع إفطار وسحور يومي في الفندق."
          : "أيام مفتوحة للصلاة والطواف والعبادة في المسجد الحرام، مع دروس دينية يومية للمجموعة.",
        ramadan
          ? "Open days for prayers, Taraweeh and Qiyam at Masjid Al-Haram, with daily iftar and suhoor at the hotel."
          : "Open days for prayers, tawaf and worship at Masjid Al-Haram, with daily religious lessons for the group."
      ),
    },
    {
      day: mkEnd,
      title: L("مزارات مكة المكرمة", "Makkah Ziyarat tour"),
      description: L(
        "جولة في المشاعر المقدسة: جبل عرفات، مزدلفة، منى، جبل النور (غار حراء)، وجبل ثور.",
        "Guided tour of the holy sites: Mount Arafat, Muzdalifah, Mina, Jabal Al-Nour (Cave of Hira) and Jabal Thawr."
      ),
    },
    {
      day: mdStart,
      title: L("السفر إلى المدينة المنورة", "Travel to Madinah"),
      description: L(
        "طواف الوداع ثم التوجه إلى المدينة المنورة، والتسكين في الفندق، وزيارة المسجد النبوي الشريف.",
        "Farewell tawaf, then travel to Madinah, check in and visit Al-Masjid an-Nabawi."
      ),
    },
    {
      day: mdStart + 1,
      toDay: last - 1,
      title: L("الإقامة في المدينة المنورة والمزارات", "Madinah stay & Ziyarat"),
      description: L(
        "الصلاة في المسجد النبوي وزيارة الروضة الشريفة حسب التصاريح، وجولة في مسجد قباء وجبل أحد ومسجد القبلتين.",
        "Prayers at the Prophet's Mosque and Rawdah visit subject to permits, plus a tour of Quba Mosque, Mount Uhud and Masjid Al-Qiblatain."
      ),
    },
    {
      day: last,
      title: L("العودة إلى أرض الوطن", "Return home"),
      description: L(
        "الانتقال إلى مطار المدينة المنورة والعودة بسلامة الله.",
        "Transfer to Madinah airport for the flight home."
      ),
    },
  ];
}

export function hajjItinerary(madinahNights: number, makkahNights: number): ItineraryDay[] {
  const last = madinahNights + makkahNights + 1;
  const mk = madinahNights + 1;
  return [
    {
      day: 1,
      title: L("السفر إلى المدينة المنورة", "Departure to Madinah"),
      description: L(
        "السفر إلى المدينة المنورة والتسكين في الفندق، وزيارة المسجد النبوي الشريف.",
        "Fly to Madinah, check in and visit Al-Masjid an-Nabawi."
      ),
    },
    {
      day: 2,
      toDay: madinahNights,
      title: L("الإقامة في المدينة المنورة", "Madinah stay"),
      description: L(
        "الصلاة في المسجد النبوي، وجولة المزارات: مسجد قباء، جبل أحد، مسجد القبلتين، مع دروس فقه الحج.",
        "Prayers at the Prophet's Mosque, Ziyarat of Quba, Uhud and Al-Qiblatain, with Hajj preparation lessons."
      ),
    },
    {
      day: mk,
      title: L("الإحرام والتوجه إلى مكة وأداء العمرة", "Ihram, travel to Makkah & Umrah"),
      description: L(
        "الإحرام من ميقات ذي الحليفة (أبيار علي) والتوجه إلى مكة المكرمة لأداء عمرة التمتع.",
        "Enter Ihram at Dhul Hulaifah (Abyar Ali) and travel to Makkah to perform Umrah (Tamattu')."
      ),
    },
    {
      day: mk + 1,
      toDay: mk + 3,
      title: L("الاستعداد للحج في مكة", "Preparing for Hajj in Makkah"),
      description: L(
        "أيام للعبادة في المسجد الحرام والاستعداد للمناسك مع المرشد الديني.",
        "Days of worship at Masjid Al-Haram and Hajj preparation sessions with the guide."
      ),
    },
    {
      day: mk + 4,
      title: L("يوم التروية – 8 ذو الحجة", "Day of Tarwiyah – 8 Dhul Hijjah"),
      description: L(
        "الإحرام بالحج والتوجه إلى مخيمات منى والمبيت بها.",
        "Enter Ihram for Hajj and move to the Mina camps for the night."
      ),
    },
    {
      day: mk + 5,
      title: L("يوم عرفة – 9 ذو الحجة", "Day of Arafah – 9 Dhul Hijjah"),
      description: L(
        "الوقوف بعرفة حتى الغروب، ثم النفرة إلى مزدلفة والمبيت بها.",
        "Standing at Arafah until sunset, then proceed to Muzdalifah for the night."
      ),
    },
    {
      day: mk + 6,
      title: L("يوم النحر – 10 ذو الحجة", "Day of Nahr – 10 Dhul Hijjah"),
      description: L(
        "رمي جمرة العقبة، والهدي، والحلق أو التقصير، وطواف الإفاضة.",
        "Stoning Jamrat Al-Aqabah, sacrifice, shaving or trimming, and Tawaf Al-Ifadah."
      ),
    },
    {
      day: mk + 7,
      toDay: mk + 9,
      title: L("أيام التشريق في منى", "Days of Tashreeq in Mina"),
      description: L(
        "المبيت في منى ورمي الجمرات الثلاث، ثم العودة إلى الفندق بمكة.",
        "Nights in Mina and stoning the three Jamarat, then return to the Makkah hotel."
      ),
    },
    {
      day: mk + 10,
      toDay: last - 1,
      title: L("طواف الوداع", "Farewell tawaf"),
      description: L(
        "أيام للعبادة في المسجد الحرام ثم أداء طواف الوداع.",
        "Final days of worship at Masjid Al-Haram followed by the farewell tawaf."
      ),
    },
    {
      day: last,
      title: L("العودة إلى أرض الوطن", "Return home"),
      description: L("الانتقال إلى مطار جدة والعودة بسلامة الله.", "Transfer to Jeddah airport for the flight home."),
    },
  ];
}
