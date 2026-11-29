"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, UserPlus, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useData, type TravelerInput } from "@/lib/store";
import { usePermissions } from "@/lib/session";
import { departureSeats, upcomingDepartures } from "@/lib/business";
import { todayIso } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/misc";
import { Field, Input, Segmented, Select, Textarea } from "@/components/ui/form";
import { PageHeader, RequirePerm } from "@/components/admin/common";
import { CITIES } from "@/lib/seed-content";
import type { BookingStatus, Relation, RoomType } from "@/lib/types";

const RELATIONS: Relation[] = ["self", "spouse", "son", "daughter", "father", "mother", "brother", "sister", "relative", "friend"];
type Row = TravelerInput & { key: string };
const blank = (rel: Relation = "relative"): Row => ({ key: Math.random().toString(36).slice(2), nameEn: "", nameAr: "", dob: "", gender: "male", nationality: "EG", passportNo: "", passportExpiry: "", nationalId: "", relation: rel, specialNeeds: "" });

export default function NewBookingPage() {
  return (
    <RequirePerm perm="bookings.manage">
      <React.Suspense fallback={null}>
        <NewBooking />
      </React.Suspense>
    </RequirePerm>
  );
}

function NewBooking() {
  const { t, td, tx, nm, fmt, dir } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const state = useData();
  const createBooking = useData((s) => s.createBooking);
  const { staff } = usePermissions();

  const [mode, setMode] = React.useState<"existing" | "new">("existing");
  const [customerId, setCustomerId] = React.useState(params.get("customer") ?? "");
  const [cq, setCq] = React.useState("");
  const [nc, setNc] = React.useState({ nameEn: "", nameAr: "", phone: "", email: "", city: "cairo", address: "", gender: "male" as "male" | "female" });
  const bookable = state.packages.filter((p) => p.publish === "published" && upcomingDepartures(p).length > 0);
  const [packageId, setPackageId] = React.useState(params.get("package") ?? bookable[0]?.id ?? "");
  const pkg = state.packages.find((p) => p.id === packageId);
  const deps = pkg ? upcomingDepartures(pkg).map((d) => ({ ...d, ...departureSeats(state, pkg, d.date) })) : [];
  const firstOpen = (pid: string) => {
    const p = state.packages.find((x) => x.id === pid);
    return p ? upcomingDepartures(p).find((d) => departureSeats(state, p, d.date).available > 0)?.date ?? "" : "";
  };
  const [date, setDate] = React.useState(() => firstOpen(packageId));
  const [roomType, setRoomType] = React.useState<RoomType>("double");
  const fromCustomer = (cid: string, row: Row): Row => {
    const c = state.customers.find((x) => x.id === cid);
    return c ? { ...row, nameEn: c.nameEn, nameAr: c.nameAr, dob: c.dob, gender: c.gender, nationality: c.nationality, passportNo: c.passportNo, passportExpiry: c.passportExpiry, nationalId: c.nationalId, relation: "self" } : row;
  };
  const [rows, setRows] = React.useState<Row[]>(() => [fromCustomer(params.get("customer") ?? "", blank("self"))]);
  const pickCustomer = (cid: string) => {
    setCustomerId(cid);
    setRows((r) => [fromCustomer(cid, r[0]), ...r.slice(1)]);
  };
  const [discount, setDiscount] = React.useState("0");
  const [assignee, setAssignee] = React.useState(staff?.role === "sales" ? staff.id : "");
  const [status, setStatus] = React.useState<BookingStatus>("under_review");
  const [requests, setRequests] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const dep = deps.find((d) => d.date === date);
  const filteredCustomers = state.customers.filter((c) => !cq.trim() || `${c.nameEn} ${c.nameAr} ${c.phone} ${c.code}`.toLowerCase().includes(cq.trim().toLowerCase())).slice(0, 60);
  const price = pkg?.prices[roomType] ?? 0;
  const total = Math.max(0, price * rows.length - (Number(discount) || 0));

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "existing" && !customerId) e.customer = t("validation.required");
    if (mode === "new") {
      if (nc.nameEn.trim().length < 3) e.ncNameEn = t("validation.minChars", { n: 3 });
      if (nc.nameAr.trim().length < 3) e.ncNameAr = t("validation.minChars", { n: 3 });
      if (!/^\+?[\d\s-]{8,16}$/.test(nc.phone)) e.ncPhone = t("validation.phone");
      if (nc.email && !/^\S+@\S+\.\S+$/.test(nc.email)) e.ncEmail = t("validation.email");
    }
    if (!pkg) e.package = t("validation.required");
    if (!date) e.date = t("validation.required");
    if (dep && dep.available < rows.length) e.date = t("booking.seatsOnly", { n: dep.available });
    rows.forEach((r, i) => {
      if (r.nameEn.trim().length < 3) e[`r${i}nameEn`] = t("validation.minChars", { n: 3 });
      if (r.nameAr.trim().length < 2) e[`r${i}nameAr`] = t("validation.minChars", { n: 2 });
      if (!r.dob) e[`r${i}dob`] = t("validation.required");
      if (r.passportNo && !/^[A-Za-z0-9]{6,9}$/.test(r.passportNo)) e[`r${i}passportNo`] = t("validation.passport");
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) { toast.error(t("validation.fixErrors")); return; }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 350));
    const res = createBooking({
      customerId: mode === "existing" ? customerId : undefined,
      newCustomer: mode === "new" ? {
        nameEn: nc.nameEn, nameAr: nc.nameAr, phone: nc.phone, email: nc.email, nationality: "EG", dob: rows[0].dob, gender: nc.gender,
        nationalId: rows[0].nationalId, passportNo: rows[0].passportNo.toUpperCase(), passportExpiry: rows[0].passportExpiry,
        address: nc.address, city: nc.city, type: rows.length > 2 ? "family" : "individual", source: "office", assignedTo: assignee || undefined,
      } : undefined,
      packageId, departureDate: date, roomType, source: "office", specialRequests: requests || undefined,
      assignedTo: assignee || undefined, discount: Number(discount) || 0, initialStatus: status,
      travelers: rows.map((r) => ({ nameEn: r.nameEn, nameAr: r.nameAr, dob: r.dob, gender: r.gender, nationality: r.nationality, passportNo: r.passportNo.toUpperCase(), passportExpiry: r.passportExpiry, nationalId: r.nationalId, relation: r.relation, specialNeeds: r.specialNeeds })),
    });
    setSaving(false);
    if (!res.ok) { toast.error(td(`errors.${res.error}`)); return; }
    toast.success(t("bookings.created", { ref: res.value.ref }));
    router.push(`/admin/bookings/${res.value.id}`);
  };

  return (
    <>
      <PageHeader title={t("bookings.new")} description={t("bookings.sub")} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={t("bookings.customer")} icon={Users} action={
              <Segmented size="sm" value={mode} onChange={setMode} options={[{ value: "existing", label: t("bookings.existingCustomer") }, { value: "new", label: t("bookings.newCustomer") }]} />
            } />
            <CardBody>
              {mode === "existing" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input value={cq} onChange={(e) => setCq(e.target.value)} placeholder={t("bookings.searchCustomer")} />
                  <Field error={errors.customer}>
                    <Select value={customerId} onChange={(e) => pickCustomer(e.target.value)} aria-invalid={!!errors.customer}>
                      <option value="">{t("forms.selectCustomer")}</option>
                      {filteredCustomers.map((c) => <option key={c.id} value={c.id}>{nm(c)} — {c.phone}</option>)}
                    </Select>
                  </Field>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t("common.nameEn")} error={errors.ncNameEn} required><Input dir="ltr" value={nc.nameEn} onChange={(e) => setNc({ ...nc, nameEn: e.target.value })} /></Field>
                  <Field label={t("common.nameAr")} error={errors.ncNameAr} required><Input dir="rtl" value={nc.nameAr} onChange={(e) => setNc({ ...nc, nameAr: e.target.value })} /></Field>
                  <Field label={t("common.phone")} error={errors.ncPhone} required><Input dir="ltr" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} /></Field>
                  <Field label={t("common.email")} error={errors.ncEmail}><Input dir="ltr" type="email" value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} /></Field>
                  <Field label={t("common.city")}><Select value={nc.city} onChange={(e) => setNc({ ...nc, city: e.target.value })}>{CITIES.map((c) => <option key={c.key} value={c.key}>{dir === "rtl" ? c.ar : c.en}</option>)}</Select></Field>
                  <Field label={t("common.address")}><Input value={nc.address} onChange={(e) => setNc({ ...nc, address: e.target.value })} /></Field>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("bookings.package")} />
            <CardBody className="grid gap-4 sm:grid-cols-3">
              <Field label={t("bookings.package")} error={errors.package} required className="sm:col-span-3">
                <Select value={packageId} onChange={(e) => { setPackageId(e.target.value); setDate(firstOpen(e.target.value)); }}>
                  {bookable.map((p) => <option key={p.id} value={p.id}>{tx(p.name)}</option>)}
                </Select>
              </Field>
              <Field label={t("bookings.departure")} error={errors.date} required>
                <Select value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.date}>
                  <option value="">{t("forms.selectDeparture")}</option>
                  {deps.map((d) => <option key={d.id} value={d.date} disabled={d.available === 0}>{fmt.date(d.date)} — {d.available === 0 ? t("booking.full") : t("forms.seatsAvailable", { n: d.available })}</option>)}
                </Select>
              </Field>
              <Field label={t("bookings.roomType")} required>
                <Select value={roomType} onChange={(e) => setRoomType(e.target.value as RoomType)}>
                  {(["double", "triple", "quad"] as RoomType[]).map((r) => <option key={r} value={r}>{td(`enums.roomType.${r}`)} — {fmt.money(pkg?.prices[r] ?? 0)}</option>)}
                </Select>
              </Field>
              <Field label={t("bookings.discount")}>
                <Input type="number" min={0} dir="ltr" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("bookings.travelersSection")} icon={UserPlus} action={
              <Button size="sm" variant="outline" onClick={() => setRows((r) => [...r, blank()])} disabled={rows.length >= 10 || (dep ? rows.length >= dep.available : false)}>
                <Plus /> {t("bookings.addAnother")}
              </Button>
            } />
            <CardBody className="space-y-5">
              {rows.map((r, i) => (
                <fieldset key={r.key} className="rounded-lg border border-line p-4">
                  <legend className="flex items-center gap-2 px-2 text-sm font-semibold">
                    {t("booking.travelerN", { n: fmt.number(i + 1) })}
                    {i > 0 && <button type="button" className="cursor-pointer text-bad" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label={t("common.remove")}><Trash2 className="size-4" /></button>}
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label={t("booking.fullNameEn")} error={errors[`r${i}nameEn`]} required><Input dir="ltr" value={r.nameEn} onChange={(e) => update(i, { nameEn: e.target.value })} /></Field>
                    <Field label={t("booking.fullNameAr")} error={errors[`r${i}nameAr`]} required><Input dir="rtl" value={r.nameAr} onChange={(e) => update(i, { nameAr: e.target.value })} /></Field>
                    <Field label={t("booking.relation")}><Select value={r.relation} onChange={(e) => update(i, { relation: e.target.value as Relation })}>{RELATIONS.map((x) => <option key={x} value={x}>{td(`enums.relation.${x}`)}</option>)}</Select></Field>
                    <Field label={t("booking.gender")}><Select value={r.gender} onChange={(e) => update(i, { gender: e.target.value as "male" | "female" })}><option value="male">{t("enums.gender.male")}</option><option value="female">{t("enums.gender.female")}</option></Select></Field>
                    <Field label={t("booking.dob")} error={errors[`r${i}dob`]} required><Input type="date" max={todayIso()} value={r.dob} onChange={(e) => update(i, { dob: e.target.value })} /></Field>
                    <Field label={t("booking.passportNo")} error={errors[`r${i}passportNo`]}><Input dir="ltr" className="uppercase" value={r.passportNo} onChange={(e) => update(i, { passportNo: e.target.value })} /></Field>
                    <Field label={t("booking.passportExpiry")}><Input type="date" value={r.passportExpiry} onChange={(e) => update(i, { passportExpiry: e.target.value })} /></Field>
                    <Field label={t("booking.nationalId")}><Input dir="ltr" maxLength={14} value={r.nationalId} onChange={(e) => update(i, { nationalId: e.target.value })} /></Field>
                    <Field label={t("booking.specialNeeds")}><Input value={r.specialNeeds} onChange={(e) => update(i, { specialNeeds: e.target.value })} /></Field>
                  </div>
                </fieldset>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardBody className="space-y-4">
              <Field label={t("bookings.assigned")}>
                <Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                  <option value="">{t("common.unassigned")}</option>
                  {state.employees.filter((e) => e.active && (e.role === "sales" || e.role === "manager")).map((e) => <option key={e.id} value={e.id}>{nm(e)}</option>)}
                </Select>
              </Field>
              <Field label={t("bookings.initialStatus")}>
                <Select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus)}>
                  {(["new", "under_review", "waiting_documents", "waiting_payment"] as BookingStatus[]).map((s) => <option key={s} value={s}>{td(`enums.bookingStatus.${s}`)}</option>)}
                </Select>
              </Field>
              <Field label={t("bookings.specialRequests")}>
                <Textarea rows={3} value={requests} onChange={(e) => setRequests(e.target.value)} />
              </Field>
              <div className="space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex justify-between"><span className="text-muted">{t("bookings.pricePerPerson")}</span><span className="tabular">{fmt.money(price)}</span></div>
                <div className="flex justify-between"><span className="text-muted">{t("bookings.travelers")}</span><span className="tabular">× {fmt.number(rows.length)}</span></div>
                <div className="flex justify-between text-base font-bold"><span>{t("bookings.total")}</span><span className="tabular">{fmt.money(total)}</span></div>
              </div>
              <Button className="w-full" size="lg" onClick={submit} loading={saving}>{t("common.create")}</Button>
              <Button className="w-full" variant="ghost" onClick={() => router.back()}>{t("common.cancel")}</Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
