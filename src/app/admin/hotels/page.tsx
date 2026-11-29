"use client";
import * as React from "react";
import Image from "next/image";
import { toast } from "sonner";
import { MapPin, Pencil, Phone, Plus, Mail } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { ALL_PHOTOS } from "@/lib/seed-content";
import { common } from "@/lib/i18n/dict-common";
import { todayIso, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge, Card, Progress, Stars } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Segmented, Select, Switch } from "@/components/ui/form";
import { PageHeader, RequirePerm } from "@/components/admin/common";
import type { City, Hotel, RoomType } from "@/lib/types";

export default function HotelsPage() {
  return (
    <RequirePerm perm="hotels.view">
      <Hotels />
    </RequirePerm>
  );
}

function Hotels() {
  const { t, td, tx, fmt } = useI18n();
  const state = useData();
  const { can } = usePermissions();
  const [city, setCity] = React.useState<City | "all">("all");
  const [edit, setEdit] = React.useState<Hotel | null | undefined>(undefined);
  const today = todayIso();
  const hotels = state.hotels.filter((h) => city === "all" || h.city === city);

  return (
    <>
      <PageHeader
        title={t("hotelsAdmin.title")}
        description={t("hotelsAdmin.sub")}
        actions={can("hotels.manage") && <Button onClick={() => setEdit(null)}><Plus /> {t("hotelsAdmin.new")}</Button>}
      />
      <Segmented className="mb-5" value={city} onChange={setCity} options={[{ value: "all", label: t("hotelsAdmin.allCities") }, { value: "makkah", label: t("enums.city.makkah") }, { value: "madinah", label: t("enums.city.madinah") }]} />
      <div className="grid gap-5 lg:grid-cols-2">
        {hotels.map((h) => {
          const pkgs = state.packages.filter((p) => p.makkahHotelId === h.id || p.madinahHotelId === h.id);
          const trips = state.trips.filter((x) => (x.makkahHotelId === h.id || x.madinahHotelId === h.id) && x.returnDate >= today);
          const rooms = state.rooms.filter((r) => r.hotelId === h.id && trips.some((x) => x.id === r.tripId));
          const used = rooms.reduce((s, r) => s + r.occupantIds.length, 0);
          const cap = rooms.reduce((s, r) => s + r.capacity, 0);
          return (
            <Card key={h.id} className={cn("overflow-hidden", !h.active && "opacity-60")}>
              <div className="flex flex-col sm:flex-row">
                <div className="relative h-44 shrink-0 sm:h-auto sm:w-48">
                  <Image src={h.image} alt={tx(h.name)} fill sizes="200px" className="object-cover" unoptimized={h.image.startsWith("data:")} />
                  <span className="absolute start-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium text-navy-900">{td(`enums.city.${h.city}`)}</span>
                </div>
                <div className="flex-1 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{tx(h.name)}</h3>
                      <Stars n={h.stars} />
                    </div>
                    {can("hotels.manage") && <Button variant="ghost" size="icon-sm" onClick={() => setEdit(h)} aria-label={t("common.edit")}><Pencil /></Button>}
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><MapPin className="size-3.5" />{tx(h.address)} · <strong className="text-ink">{t("common.meters", { n: fmt.number(h.distanceM) })}</strong> {t("common.fromHaram")}</p>
                  <div className="mt-3 overflow-hidden rounded-md border border-line">
                    <table className="w-full text-xs">
                      <thead><tr className="bg-canvas text-muted"><th className="px-2 py-1.5 text-start font-medium">{t("hotelsAdmin.rooms")}</th><th className="px-2 py-1.5 text-center font-medium">{t("hotelsAdmin.capacity")}</th><th className="px-2 py-1.5 text-center font-medium">{t("hotelsAdmin.roomCount")}</th><th className="px-2 py-1.5 text-end font-medium">{t("hotelsAdmin.pricePerNight")}</th></tr></thead>
                      <tbody>{h.rooms.map((r) => <tr key={r.type} className="border-t border-line"><td className="px-2 py-1.5">{td(`enums.roomType.${r.type}`)}</td><td className="px-2 py-1.5 text-center tabular">{fmt.number(r.capacity)}</td><td className="px-2 py-1.5 text-center tabular">{fmt.number(r.count)}</td><td className="px-2 py-1.5 text-end tabular">{fmt.number(r.pricePerNight)} SAR</td></tr>)}</tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
                    <span className="flex items-center gap-1" dir="ltr"><Phone className="size-3.5" />{h.phone}</span>
                    <span className="flex items-center gap-1"><Mail className="size-3.5" />{h.email}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge tone="info">{t("hotelsAdmin.packagesN", { n: fmt.number(pkgs.length) })}</Badge>
                    <Badge tone="teal">{t("hotelsAdmin.tripsN", { n: fmt.number(trips.length) })}</Badge>
                    {!h.active && <Badge tone="neutral">{t("common.inactive")}</Badge>}
                  </div>
                  {cap > 0 && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs text-muted">{t("hotelsAdmin.allocation")}: {t("hotelsAdmin.allocatedBeds", { used: fmt.number(used), cap: fmt.number(cap) })}</p>
                      <Progress value={(used / cap) * 100} />
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      <HotelDialog hotel={edit} onClose={() => setEdit(undefined)} />
    </>
  );
}

function HotelDialog(props: { hotel: Hotel | null | undefined; onClose: () => void }) {
  return props.hotel !== undefined ? <HotelDialogBody key={props.hotel?.id ?? "new"} {...props} /> : null;
}

function HotelDialogBody({ hotel, onClose }: { hotel: Hotel | null | undefined; onClose: () => void }) {
  const { t, td } = useI18n();
  const saveHotel = useData((s) => s.saveHotel);
  const blank: Omit<Hotel, "id"> = {
    name: { ar: "", en: "" }, city: "makkah", stars: 4, address: { ar: "", en: "" }, distanceM: 300, phone: "", email: "", image: ALL_PHOTOS[1], gallery: [], amenities: ["wifi"], active: true,
    rooms: [{ type: "double", capacity: 2, count: 20, pricePerNight: 600 }, { type: "triple", capacity: 3, count: 20, pricePerNight: 700 }, { type: "quad", capacity: 4, count: 20, pricePerNight: 800 }],
  };
  const [h, setH] = React.useState(() => (hotel ? structuredClone(hotel) : blank));
  const [err, setErr] = React.useState("");
  const updRoom = (type: RoomType, patch: Partial<Hotel["rooms"][number]>) => setH({ ...h, rooms: h.rooms.map((r) => (r.type === type ? { ...r, ...patch } : r)) });
  return (
    <Dialog
      open={hotel !== undefined}
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={hotel ? t("hotelsAdmin.edit") : t("hotelsAdmin.new")}
      footer={<><Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button><Button onClick={() => {
        if (h.name.ar.trim().length < 3 || h.name.en.trim().length < 3) { setErr(t("validation.fixErrors")); return; }
        saveHotel(h, hotel?.id);
        toast.success(t("hotelsAdmin.saved"));
        onClose();
      }}>{t("common.save")}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("common.nameAr")} required><Input dir="rtl" value={h.name.ar} onChange={(e) => setH({ ...h, name: { ...h.name, ar: e.target.value } })} /></Field>
        <Field label={t("common.nameEn")} required><Input dir="ltr" value={h.name.en} onChange={(e) => setH({ ...h, name: { ...h.name, en: e.target.value } })} /></Field>
        <Field label={t("common.city")}><Select value={h.city} onChange={(e) => setH({ ...h, city: e.target.value as City })}><option value="makkah">{t("enums.city.makkah")}</option><option value="madinah">{t("enums.city.madinah")}</option></Select></Field>
        <Field label={t("hotelsAdmin.stars")}><Select value={h.stars} onChange={(e) => setH({ ...h, stars: Number(e.target.value) })}>{[3, 4, 5].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</Select></Field>
        <Field label={`${t("common.address")} (AR)`}><Input dir="rtl" value={h.address.ar} onChange={(e) => setH({ ...h, address: { ...h.address, ar: e.target.value } })} /></Field>
        <Field label={`${t("common.address")} (EN)`}><Input dir="ltr" value={h.address.en} onChange={(e) => setH({ ...h, address: { ...h.address, en: e.target.value } })} /></Field>
        <Field label={t("hotelsAdmin.distance")}><Input type="number" min={0} dir="ltr" value={h.distanceM} onChange={(e) => setH({ ...h, distanceM: Number(e.target.value) })} /></Field>
        <Field label={t("common.phone")}><Input dir="ltr" value={h.phone} onChange={(e) => setH({ ...h, phone: e.target.value })} /></Field>
        <Field label={t("common.email")} className="sm:col-span-2"><Input dir="ltr" value={h.email} onChange={(e) => setH({ ...h, email: e.target.value })} /></Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[13px] font-medium text-ink-soft">{t("hotelsAdmin.rooms")}</p>
          <div className="space-y-2">
            {h.rooms.map((r) => (
              <div key={r.type} className="grid grid-cols-[100px_1fr_1fr] items-center gap-2">
                <span className="text-sm">{td(`enums.roomType.${r.type}`)}</span>
                <Input type="number" min={0} dir="ltr" value={r.count} onChange={(e) => updRoom(r.type, { count: Number(e.target.value) })} aria-label={t("hotelsAdmin.roomCount")} placeholder={t("hotelsAdmin.roomCount")} />
                <Input type="number" min={0} dir="ltr" value={r.pricePerNight} onChange={(e) => updRoom(r.type, { pricePerNight: Number(e.target.value) })} aria-label={t("hotelsAdmin.pricePerNight")} placeholder={t("hotelsAdmin.pricePerNight")} />
              </div>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[13px] font-medium text-ink-soft">{t("hotelsAdmin.amenities")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.keys(common.amenities).map((a) => <Checkbox key={a} checked={h.amenities.includes(a)} onChange={(v) => setH({ ...h, amenities: v ? [...h.amenities, a] : h.amenities.filter((x) => x !== a) })} label={td(`amenities.${a}`)} />)}
          </div>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[13px] font-medium text-ink-soft">{t("hotelsAdmin.image")}</p>
          <div className="grid grid-cols-5 gap-2">
            {ALL_PHOTOS.map((p) => (
              <button key={p} type="button" onClick={() => setH({ ...h, image: p })} className={cn("relative aspect-square cursor-pointer overflow-hidden rounded-md ring-2", h.image === p ? "ring-blue-brand" : "ring-transparent")}>
                <Image src={p} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2"><Switch checked={h.active} onCheckedChange={(v) => setH({ ...h, active: v })} label={t("common.active")} /></div>
        {err && <p className="text-sm text-bad sm:col-span-2">{err}</p>}
      </div>
    </Dialog>
  );
}
