// Sanity checks for the demo dataset: counts, referential integrity, finance.
import { generateSeed } from "../src/lib/seed";
import { bookingMoney, financeSummary, packageStatus, packageSeats, confirmationChecks, bookingDocSummary } from "../src/lib/business";

const d = generateSeed();
const counts = Object.fromEntries(Object.entries(d).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).length]));
console.log("counts", counts);
const ids = (arr: { id: string }[]) => new Set(arr.map((x) => x.id));
const C = ids(d.customers), B = ids(d.bookings), P = ids(d.packages), T = ids(d.travelers), TR = ids(d.trips);
const errs: string[] = [];
d.bookings.forEach((b) => { if (!C.has(b.customerId)) errs.push("booking cust " + b.id); if (!P.has(b.packageId)) errs.push("booking pkg " + b.id); });
d.travelers.forEach((t) => { if (!B.has(t.bookingId)) errs.push("trav booking " + t.id); if (t.tripId && !TR.has(t.tripId)) errs.push("trav trip"); });
d.payments.forEach((p) => { if (!B.has(p.bookingId)) errs.push("pay booking " + p.id); });
d.documents.forEach((x) => { if (x.travelerId && !T.has(x.travelerId)) errs.push("doc trav " + x.id); });
d.rooms.forEach((r) => { if (r.occupantIds.length > r.capacity) errs.push("room over " + r.id); r.occupantIds.forEach((o) => { if (!T.has(o)) errs.push("room occ"); }); });
if (new Set(d.travelers.map((t) => t.id)).size !== d.travelers.length) errs.push("dup traveler ids");
const now = new Date().toISOString();
[...d.payments.map((p) => p.date), ...d.bookings.map((b) => b.createdAt)].forEach((x) => { if (x > now) errs.push("future date " + x); });
console.log("integrity errors", errs.length, errs.slice(0, 10));
for (const p of d.packages) console.log(p.code.padEnd(12), packageStatus(d, p).padEnd(13), JSON.stringify(packageSeats(d, p)));
const fmt = (n: number) => Math.round(n).toLocaleString("en");
const f = financeSummary(d);
console.log("finance", Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fmt(v)])));
for (const b of d.bookings.slice(0, 40)) {
  const m = bookingMoney(d, b); const docs = bookingDocSummary(d, b.id);
  const failed = confirmationChecks(d, b).filter((c) => !c.ok).map((c) => c.key).join(",");
  console.log(b.ref, b.status.padEnd(17), b.createdAt.slice(0, 10), "trav", m.travelers, "gross", fmt(m.gross).padStart(10), "paid", fmt(m.paid).padStart(10), "rem", fmt(m.remaining).padStart(10), "pend", fmt(m.pending), "docs", `${docs.approved}/${docs.required}`, failed ? "FAILS:" + failed : "");
}
console.log("demo customer bookings", d.bookings.filter((b) => b.customerId === d.customers[0].id).map((b) => b.ref + " " + b.status));
console.log("json size KB", Math.round(JSON.stringify(d).length / 1024));
