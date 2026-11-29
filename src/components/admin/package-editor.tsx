"use client";
import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarPlus, ExternalLink, FileText, ImagePlus, Plus, Trash2, Wand2, Eye, EyeOff, Save, Check, Upload,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { departureSeats, packageStatus } from "@/lib/business";
import { fileToStoredDataUrl, cn, uid } from "@/lib/utils";
import { ALL_PHOTOS, hajjItinerary, umrahItinerary } from "@/lib/seed-content";
import { common } from "@/lib/i18n/dict-common";
import { Button } from "../ui/button";
import { Card, CardBody, CardHeader, Badge } from "../ui/misc";
import { Checkbox, Field, Input, Select, Textarea, Switch } from "../ui/form";
import { Dialog } from "../ui/dialog";
import { PackageStatusBadge } from "../status";
import { PageHeader } from "./common";
import type { ItineraryDay, PackageCategory, PackageTier, PackageType, TravelPackage } from "@/lib/types";

const SERVICE_KEYS = Object.keys(common.services);
type Draft = Omit<TravelPackage, "id" | "code" | "createdAt" | "updatedAt"> & { code?: string };

function emptyDraft(hotels: { id: string; city: string }[]): Draft {
  return {
    name: { ar: "", en: "" },
    type: "umrah",
    category: "regular_umrah",
    tier: "economy",
    publish: "draft",
    featured: false,
    durationDays: 10,
    departures: [{ id: uid("d"), date: "", seats: 40 }],
    makkahHotelId: hotels.find((h) => h.city === "makkah")?.id ?? "",
    madinahHotelId: hotels.find((h) => h.city === "madinah")?.id ?? "",
    makkahNights: 5,
    madinahNights: 4,
    airline: "EgyptAir",
    departureAirport: "CAI",
    arrivalAirport: "JED",
    returnAirport: "MED",
    prices: { double: 0, triple: 0, quad: 0 },
    image: ALL_PHOTOS[0],
    gallery: [],
    summary: { ar: "", en: "" },
    itinerary: umrahItinerary(5, 4),
    included: ["visa", "flights", "hotels", "transport", "guide", "insurance"],
    excluded: ["personalExpenses"],
  };
}

export function PackageEditor({ id }: { id?: string }) {
  const { t, td, tx, fmt } = useI18n();
  const router = useRouter();
  const state = useData();
  const savePackage = useData((s) => s.savePackage);
  const existing = id ? state.packages.find((p) => p.id === id) : undefined;
  const [d, setD] = React.useState<Draft>(() => (existing ? structuredClone(existing) : emptyDraft(state.hotels)));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [library, setLibrary] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const imgInput = React.useRef<HTMLInputElement>(null);
  const pdfInput = React.useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const makkahHotels = state.hotels.filter((h) => h.city === "makkah");
  const madinahHotels = state.hotels.filter((h) => h.city === "madinah");
  const bookedFor = (date: string) => (existing ? departureSeats(state, existing, date).booked : 0);

  const validate = () => {
    const e: Record<string, string> = {};
    if (d.name.ar.trim().length < 3) e.nameAr = t("validation.minChars", { n: 3 });
    if (d.name.en.trim().length < 3) e.nameEn = t("validation.minChars", { n: 3 });
    if (d.durationDays < 3) e.duration = t("validation.invalid");
    if (d.makkahNights + d.madinahNights !== d.durationDays - 1) e.nights = t("packagesAdmin.nightsMismatch", { n: d.makkahNights + d.madinahNights, expected: d.durationDays - 1 });
    if (d.departures.length === 0) e.departures = t("packagesAdmin.minOneDeparture");
    d.departures.forEach((x, i) => {
      if (!x.date) e[`dep${i}`] = t("validation.required");
      if (!(x.seats > 0)) e[`dep${i}`] = t("validation.positive");
      const booked = bookedFor(x.date);
      if (x.seats < booked) e[`dep${i}`] = t("packagesAdmin.seatsBelowBooked", { n: booked });
    });
    (["double", "triple", "quad"] as const).forEach((r) => { if (!(d.prices[r] > 0)) e[`price_${r}`] = t("validation.positive"); });
    if (!d.makkahHotelId) e.makkah = t("validation.required");
    if (!d.madinahHotelId) e.madinah = t("validation.required");
    if (d.itinerary.some((x) => !x.title.ar.trim() || !x.title.en.trim())) e.itinerary = t("validation.required");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (publish?: TravelPackage["publish"]) => {
    if (!validate()) { toast.error(t("validation.fixErrors")); return; }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 300));
    const payload = { ...d, publish: publish ?? d.publish, departures: [...d.departures].sort((a, b) => a.date.localeCompare(b.date)) };
    const newId = savePackage(payload, id);
    setSaving(false);
    toast.success(publish === "published" ? t("packagesAdmin.published") : id ? t("packagesAdmin.saved") : t("packagesAdmin.created"));
    if (!id) router.push(`/admin/packages/${newId}`);
    else setD((x) => ({ ...x, publish: payload.publish }));
  };

  const onType = (type: PackageType) => {
    setD((x) => ({
      ...x,
      type,
      category: type === "hajj" ? "hajj" : x.category === "hajj" ? "regular_umrah" : x.category,
      arrivalAirport: type === "hajj" ? "MED" : "JED",
      returnAirport: type === "hajj" ? "JED" : "MED",
    }));
  };

  const regenerateItinerary = () => {
    set("itinerary", d.type === "hajj" ? hajjItinerary(d.madinahNights, d.makkahNights) : umrahItinerary(d.makkahNights, d.madinahNights, d.category === "ramadan_umrah"));
  };

  const updDay = (i: number, patch: Partial<ItineraryDay>) => set("itinerary", d.itinerary.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const status = existing ? packageStatus(state, existing) : "draft";

  return (
    <>
      <PageHeader
        title={existing ? tx(existing.name) : t("packagesAdmin.new")}
        description={existing ? <span className="font-mono" dir="ltr">{existing.code}</span> : t("packagesAdmin.sub")}
        meta={existing && <><PackageStatusBadge status={status} /><Badge tone={d.publish === "published" ? "teal" : "neutral"} dot>{td(`enums.publish.${d.publish}`)}</Badge></>}
        actions={
          <>
            {existing && <Button asChild variant="outline"><Link href={`/packages/${existing.id}`} target="_blank"><ExternalLink /> {t("packagesAdmin.viewOnSite")}</Link></Button>}
            {existing && d.publish === "published" ? (
              <Button variant="outline" onClick={() => save("draft")} loading={saving}><EyeOff /> {t("packagesAdmin.unpublish")}</Button>
            ) : (
              <Button variant="outline" onClick={() => save("draft")} loading={saving}><Save /> {t("packagesAdmin.saveDraft")}</Button>
            )}
            {d.publish === "published" ? (
              <Button onClick={() => save("published")} loading={saving}><Check /> {t("common.saveChanges")}</Button>
            ) : (
              <Button variant="accent" onClick={() => save("published")} loading={saving}><Eye /> {t("packagesAdmin.saveAndPublish")}</Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={t("packagesAdmin.sections.basics")} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label={t("packagesAdmin.nameAr")} error={errors.nameAr} required><Input dir="rtl" value={d.name.ar} onChange={(e) => set("name", { ...d.name, ar: e.target.value })} aria-invalid={!!errors.nameAr} /></Field>
              <Field label={t("packagesAdmin.nameEn")} error={errors.nameEn} required><Input dir="ltr" value={d.name.en} onChange={(e) => set("name", { ...d.name, en: e.target.value })} aria-invalid={!!errors.nameEn} /></Field>
              <Field label={t("common.type")} required>
                <Select value={d.type} onChange={(e) => onType(e.target.value as PackageType)}>
                  <option value="umrah">{t("enums.packageType.umrah")}</option>
                  <option value="hajj">{t("enums.packageType.hajj")}</option>
                </Select>
              </Field>
              <Field label={t("common.category")} required>
                <Select value={d.category} onChange={(e) => set("category", e.target.value as PackageCategory)}>
                  {(d.type === "hajj" ? ["hajj"] : ["regular_umrah", "ramadan_umrah"]).map((c) => <option key={c} value={c}>{td(`enums.packageCategory.${c}`)}</option>)}
                </Select>
              </Field>
              <Field label={t("listing.tier")} required>
                <Select value={d.tier} onChange={(e) => set("tier", e.target.value as PackageTier)}>
                  {(["economy", "premium", "vip"] as const).map((c) => <option key={c} value={c}>{td(`enums.tier.${c}`)}</option>)}
                </Select>
              </Field>
              <Field label={t("packagesAdmin.durationDays")} error={errors.duration} required>
                <Input type="number" min={3} max={45} value={d.durationDays} onChange={(e) => set("durationDays", Number(e.target.value))} dir="ltr" />
              </Field>
              <Field label={t("packagesAdmin.summaryAr")} className="sm:col-span-2"><Textarea dir="rtl" rows={2} value={d.summary.ar} onChange={(e) => set("summary", { ...d.summary, ar: e.target.value })} /></Field>
              <Field label={t("packagesAdmin.summaryEn")} className="sm:col-span-2"><Textarea dir="ltr" rows={2} value={d.summary.en} onChange={(e) => set("summary", { ...d.summary, en: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Switch checked={d.featured} onCheckedChange={(v) => set("featured", v)} label={t("packagesAdmin.featured")} /></div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("packagesAdmin.sections.departures")} action={<Button size="sm" variant="outline" onClick={() => set("departures", [...d.departures, { id: uid("d"), date: "", seats: 40 }])}><CalendarPlus /> {t("packagesAdmin.addDeparture")}</Button>} />
            <CardBody className="space-y-3">
              {errors.departures && <p className="text-xs text-bad">{errors.departures}</p>}
              {d.departures.map((x, i) => {
                const booked = bookedFor(x.date);
                return (
                  <div key={x.id} className="grid items-start gap-3 sm:grid-cols-[1fr_140px_120px_auto]">
                    <Field label={i === 0 ? t("packagesAdmin.departureDate") : undefined} error={errors[`dep${i}`]}>
                      <Input type="date" value={x.date} onChange={(e) => set("departures", d.departures.map((y, j) => (j === i ? { ...y, date: e.target.value } : y)))} aria-invalid={!!errors[`dep${i}`]} />
                    </Field>
                    <Field label={i === 0 ? t("packagesAdmin.seats") : undefined}>
                      <Input type="number" min={1} value={x.seats} onChange={(e) => set("departures", d.departures.map((y, j) => (j === i ? { ...y, seats: Number(e.target.value) } : y)))} dir="ltr" />
                    </Field>
                    <Field label={i === 0 ? t("packagesAdmin.booked") : undefined}>
                      <p className="flex h-9 items-center text-sm text-ink-soft tabular">{fmt.number(booked)}</p>
                    </Field>
                    <Button variant="ghost" size="icon" className={cn("text-bad", i === 0 && "sm:mt-6")} disabled={booked > 0 || d.departures.length === 1} onClick={() => set("departures", d.departures.filter((_, j) => j !== i))} aria-label={t("common.remove")}><Trash2 /></Button>
                  </div>
                );
              })}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("packagesAdmin.sections.hotels")} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label={t("details.makkahHotel")} error={errors.makkah} required>
                <Select value={d.makkahHotelId} onChange={(e) => set("makkahHotelId", e.target.value)}>
                  {makkahHotels.map((h) => <option key={h.id} value={h.id}>{tx(h.name)} · {"★".repeat(h.stars)} · {fmt.number(h.distanceM)}m</option>)}
                </Select>
              </Field>
              <Field label={t("packagesAdmin.makkahNights")} error={errors.nights}><Input type="number" min={1} value={d.makkahNights} onChange={(e) => set("makkahNights", Number(e.target.value))} dir="ltr" /></Field>
              <Field label={t("details.madinahHotel")} error={errors.madinah} required>
                <Select value={d.madinahHotelId} onChange={(e) => set("madinahHotelId", e.target.value)}>
                  {madinahHotels.map((h) => <option key={h.id} value={h.id}>{tx(h.name)} · {"★".repeat(h.stars)} · {fmt.number(h.distanceM)}m</option>)}
                </Select>
              </Field>
              <Field label={t("packagesAdmin.madinahNights")}><Input type="number" min={1} value={d.madinahNights} onChange={(e) => set("madinahNights", Number(e.target.value))} dir="ltr" /></Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("packagesAdmin.sections.flights")} />
            <CardBody className="grid gap-4 sm:grid-cols-4">
              <Field label={t("packagesAdmin.airline")}><Select value={d.airline} onChange={(e) => set("airline", e.target.value)}>{["EgyptAir", "Saudia", "Nile Air", "flynas", "flyadeal"].map((a) => <option key={a} value={a}>{a}</option>)}</Select></Field>
              <Field label={t("details.departureAirport")}><Select value={d.departureAirport} onChange={(e) => set("departureAirport", e.target.value)}>{["CAI", "HBE"].map((a) => <option key={a} value={a}>{a}</option>)}</Select></Field>
              <Field label={t("details.arrivalAirport")}><Select value={d.arrivalAirport} onChange={(e) => set("arrivalAirport", e.target.value)}>{["JED", "MED"].map((a) => <option key={a} value={a}>{a}</option>)}</Select></Field>
              <Field label={t("details.returnAirport")}><Select value={d.returnAirport} onChange={(e) => set("returnAirport", e.target.value)}>{["JED", "MED"].map((a) => <option key={a} value={a}>{a}</option>)}</Select></Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("packagesAdmin.sections.pricing")} />
            <CardBody className="grid gap-4 sm:grid-cols-3">
              {(["double", "triple", "quad"] as const).map((r) => (
                <Field key={r} label={td(`enums.roomType.${r}`)} error={errors[`price_${r}`]} required>
                  <Input type="number" min={0} step={500} value={d.prices[r] || ""} onChange={(e) => set("prices", { ...d.prices, [r]: Number(e.target.value) })} dir="ltr" aria-invalid={!!errors[`price_${r}`]} />
                </Field>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("packagesAdmin.sections.services")} />
            <CardBody className="grid gap-6 md:grid-cols-2">
              {(["included", "excluded"] as const).map((k) => (
                <div key={k}>
                  <p className="mb-3 text-sm font-semibold">{t(`packagesAdmin.${k}`)}</p>
                  <div className="grid gap-2">
                    {SERVICE_KEYS.map((s) => (
                      <Checkbox
                        key={s}
                        checked={d[k].includes(s)}
                        disabled={d[k === "included" ? "excluded" : "included"].includes(s)}
                        onChange={(v) => set(k, v ? [...d[k], s] : d[k].filter((x) => x !== s))}
                        label={td(`services.${s}`)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("packagesAdmin.sections.itinerary")} action={
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={regenerateItinerary}><Wand2 /> {t("common.reset")}</Button>
                <Button size="sm" variant="outline" onClick={() => set("itinerary", [...d.itinerary, { day: (d.itinerary.at(-1)?.toDay ?? d.itinerary.at(-1)?.day ?? 0) + 1, title: { ar: "", en: "" }, description: { ar: "", en: "" } }])}><Plus /> {t("packagesAdmin.addDay")}</Button>
              </div>
            } />
            <CardBody className="space-y-4">
              {errors.itinerary && <p className="text-xs text-bad">{errors.itinerary}</p>}
              {d.itinerary.map((x, i) => (
                <div key={i} className="rounded-lg border border-line p-4">
                  <div className="mb-3 flex items-end gap-3">
                    <Field label={t("packagesAdmin.dayFrom")} className="w-24"><Input type="number" min={1} value={x.day} onChange={(e) => updDay(i, { day: Number(e.target.value) })} dir="ltr" /></Field>
                    <Field label={t("packagesAdmin.dayTo")} className="w-24"><Input type="number" min={1} value={x.toDay ?? ""} onChange={(e) => updDay(i, { toDay: e.target.value ? Number(e.target.value) : undefined })} dir="ltr" /></Field>
                    <Button variant="ghost" size="icon" className="ms-auto text-bad" onClick={() => set("itinerary", d.itinerary.filter((_, j) => j !== i))} aria-label={t("common.remove")}><Trash2 /></Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={t("packagesAdmin.titleAr")}><Input dir="rtl" value={x.title.ar} onChange={(e) => updDay(i, { title: { ...x.title, ar: e.target.value } })} /></Field>
                    <Field label={t("packagesAdmin.titleEn")}><Input dir="ltr" value={x.title.en} onChange={(e) => updDay(i, { title: { ...x.title, en: e.target.value } })} /></Field>
                    <Field label={t("packagesAdmin.descAr")}><Textarea dir="rtl" rows={2} value={x.description.ar} onChange={(e) => updDay(i, { description: { ...x.description, ar: e.target.value } })} /></Field>
                    <Field label={t("packagesAdmin.descEn")}><Textarea dir="ltr" rows={2} value={x.description.en} onChange={(e) => updDay(i, { description: { ...x.description, en: e.target.value } })} /></Field>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader title={t("packagesAdmin.sections.media")} />
            <CardBody className="space-y-4">
              <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-subtle">
                {d.image && <Image src={d.image} alt="" fill sizes="340px" className="object-cover" unoptimized={d.image.startsWith("data:")} />}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setLibrary(true)}><ImagePlus /> {t("packagesAdmin.chooseFromLibrary")}</Button>
                <Button variant="outline" size="sm" onClick={() => imgInput.current?.click()}><Upload /> {t("packagesAdmin.uploadImage")}</Button>
                <input ref={imgInput} type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await fileToStoredDataUrl(f, 1400, 0.75);
                  if (url) setD((x) => ({ ...x, image: url, gallery: [url, ...x.gallery].slice(0, 4) }));
                }} />
              </div>
              <div className="border-t border-line pt-4">
                <p className="mb-2 text-sm font-medium">{t("packagesAdmin.itineraryPdf")}</p>
                {d.itineraryPdf ? (
                  <div className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2"><FileText className="size-4 shrink-0 text-bad" /><span className="truncate">{d.itineraryPdf.name}</span></span>
                    <button type="button" className="cursor-pointer text-bad" onClick={() => set("itineraryPdf", undefined)} aria-label={t("common.remove")}><Trash2 className="size-4" /></button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" className="w-full" onClick={() => pdfInput.current?.click()}><FileText /> {t("packagesAdmin.uploadPdf")}</Button>
                )}
                <input ref={pdfInput} type="file" accept="application/pdf" className="hidden" onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) set("itineraryPdf", { name: f.name, size: f.size });
                }} />
                <p className="mt-2 text-xs text-muted">{t("packagesAdmin.pdfNote")}</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="space-y-2 text-sm">
              {(["quad", "triple", "double"] as const).map((r) => (
                <div key={r} className="flex justify-between"><span className="text-muted">{td(`enums.roomType.${r}`)}</span><span className="font-semibold tabular">{fmt.money(d.prices[r] || 0)}</span></div>
              ))}
              <div className="flex justify-between border-t border-line pt-2"><span className="text-muted">{t("packagesAdmin.seats")}</span><span className="font-semibold tabular">{fmt.number(d.departures.reduce((s, x) => s + (x.seats || 0), 0))}</span></div>
            </CardBody>
          </Card>
        </div>
      </div>

      <Dialog open={library} onOpenChange={setLibrary} size="lg" title={t("packagesAdmin.chooseFromLibrary")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ALL_PHOTOS.map((p) => (
            <button key={p} type="button" onClick={() => { setD((x) => ({ ...x, image: p, gallery: [p, ...x.gallery.filter((g) => g !== p)].slice(0, 4) })); setLibrary(false); }}
              className={cn("relative aspect-[16/10] cursor-pointer overflow-hidden rounded-lg ring-2", d.image === p ? "ring-blue-brand" : "ring-transparent hover:ring-line-strong")}>
              <Image src={p} alt="" fill sizes="220px" className="object-cover" />
            </button>
          ))}
        </div>
      </Dialog>
    </>
  );
}
