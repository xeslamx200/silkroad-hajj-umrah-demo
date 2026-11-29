"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Mail, MapPin, MessageCircle, Phone, Clock, ChevronDown, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { useData } from "@/lib/store";
import { Button } from "../ui/button";
import { Field, Input, Select, Textarea } from "../ui/form";
import { isPubliclyVisible } from "@/lib/business";

export function SectionHeading({
  eyebrow, title, subtitle, align = "center", action, light,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: "center" | "start";
  action?: React.ReactNode;
  light?: boolean;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-4", align === "center" ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between")}>
      <div className={cn(align === "center" && "max-w-2xl")}>
        {eyebrow && (
          <p className={cn("mb-2 inline-flex items-center gap-2 text-[13px] font-semibold", light ? "text-sky-brand" : "text-teal-brand-dark")}>
            <span className="h-px w-6 bg-current" />
            {eyebrow}
          </p>
        )}
        <h2 className={cn("text-[28px] font-bold leading-tight sm:text-[32px]", light ? "text-white" : "text-navy-900")}>{title}</h2>
        {subtitle && <p className={cn("mt-3 text-[15px] leading-relaxed", light ? "text-white/70" : "text-ink-soft")}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function usePublicPackages(type?: "hajj" | "umrah") {
  const packages = useData((s) => s.packages);
  const bookings = useData((s) => s.bookings);
  const travelers = useData((s) => s.travelers);
  const settings = useData((s) => s.settings);
  return React.useMemo(
    () => packages.filter((p) => (!type || p.type === type) && isPubliclyVisible({ bookings, travelers, settings }, p)),
    [packages, bookings, travelers, settings, type]
  );
}

export function FaqList() {
  const { t } = useI18n();
  const deposit = useData((s) => s.settings.depositPercent);
  const items = [1, 2, 3, 4, 5, 6] as const;
  const [open, setOpen] = React.useState<number | null>(1);
  return (
    <div className="divide-y divide-line rounded-xl border border-line bg-white">
      {items.map((i) => {
        const isOpen = open === i;
        return (
          <div key={i}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-start text-[15px] font-semibold text-ink hover:bg-canvas/60"
            >
              {t(`home.faq.q${i}`)}
              <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", isOpen && "rotate-180")} />
            </button>
            {isOpen && <p className="animate-fade-in px-5 pb-5 text-sm leading-relaxed text-ink-soft">{t(`home.faq.a${i}`, { percent: deposit })}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function ContactBlock() {
  const { t, tx } = useI18n();
  const settings = useData((s) => s.settings);
  const saveCustomer = useData((s) => s.saveCustomer);
  const addCommunication = useData((s) => s.addCommunication);
  const customers = useData((s) => s.customers);
  const schema = z.object({
    name: z.string().min(3, t("validation.minChars", { n: 3 })),
    phone: z.string().regex(/^\+?[\d\s-]{8,16}$/, t("validation.phone")),
    interest: z.enum(["umrah", "hajj"]),
    message: z.string().min(5, t("validation.minChars", { n: 5 })),
  });
  type F = z.infer<typeof schema>;
  const { register, handleSubmit, reset, formState } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { interest: "umrah" } });
  const [sending, setSending] = React.useState(false);

  const onSubmit = async (v: F) => {
    setSending(true);
    await new Promise((r) => setTimeout(r, 500));
    // Website inquiries become CRM leads with a logged communication
    const existing = customers.find((c) => c.phone.replace(/\D/g, "") === v.phone.replace(/\D/g, ""));
    let id = existing?.id;
    if (!id) {
      const r = saveCustomer({
        nameAr: v.name, nameEn: v.name, phone: v.phone, email: "", nationality: "EG", dob: "", gender: "male",
        nationalId: "", passportNo: "", passportExpiry: "", address: "", city: "cairo", type: "individual", source: "website",
        assignedTo: undefined,
      });
      if (r.ok) id = r.value;
    }
    if (id) addCommunication(id, { channel: "email", direction: "in", summary: `[${v.interest.toUpperCase()}] ${v.message}` });
    setSending(false);
    reset();
    toast.success(t("home.formSent"));
  };

  const items = [
    { icon: Phone, label: t("common.phone"), value: <span dir="ltr">{settings.companyPhone}</span> },
    { icon: MessageCircle, label: t("home.whatsapp"), value: <span dir="ltr">{settings.companyWhatsapp}</span> },
    { icon: Mail, label: t("common.email"), value: settings.companyEmail },
    { icon: MapPin, label: t("common.address"), value: tx(settings.companyAddress) },
    { icon: Clock, label: t("home.hours"), value: t("home.hoursValue") },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-3">
        {items.map((it, i) => (
          <div key={i} className="flex items-start gap-4 rounded-xl border border-line bg-white p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
              <it.icon className="size-[18px]" />
            </div>
            <div>
              <p className="text-xs text-muted">{it.label}</p>
              <p className="mt-0.5 text-[15px] font-medium text-ink">{it.value}</p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl border border-line bg-white p-6 shadow-card" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("home.formName")} error={formState.errors.name?.message} required>
            <Input {...register("name")} aria-invalid={!!formState.errors.name} />
          </Field>
          <Field label={t("home.formPhone")} error={formState.errors.phone?.message} required>
            <Input {...register("phone")} dir="ltr" placeholder="+20 1xx xxx xxxx" aria-invalid={!!formState.errors.phone} />
          </Field>
          <Field label={t("home.formInterest")} className="sm:col-span-2">
            <Select {...register("interest")}>
              <option value="umrah">{t("enums.packageType.umrah")}</option>
              <option value="hajj">{t("enums.packageType.hajj")}</option>
            </Select>
          </Field>
          <Field label={t("home.formMessage")} error={formState.errors.message?.message} className="sm:col-span-2" required>
            <Textarea rows={4} {...register("message")} aria-invalid={!!formState.errors.message} />
          </Field>
        </div>
        <Button type="submit" className="mt-5 w-full sm:w-auto" size="lg" loading={sending}>
          <Send className="rtl:-scale-x-100" /> {t("home.formSend")}
        </Button>
      </form>
    </div>
  );
}
