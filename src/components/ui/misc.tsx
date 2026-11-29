"use client";
import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as DM from "@radix-ui/react-dropdown-menu";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn, initials } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { LucideIcon } from "lucide-react";

// ---------------- Card ----------------
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-line bg-white shadow-card", className)} {...props} />;
}

export function CardHeader({
  title, description, action, className, icon: Icon,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3 border-b border-line px-5 py-3.5", className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-muted" />}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

// ---------------- Badge ----------------
export type Tone = "ok" | "warn" | "bad" | "info" | "neutral" | "navy" | "teal";
const toneCls: Record<Tone, string> = {
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  bad: "bg-bad-bg text-bad",
  info: "bg-info-bg text-info",
  neutral: "bg-neutral-bg text-neutral",
  navy: "bg-navy-900 text-white",
  teal: "bg-[#e3f7f8] text-teal-brand-dark",
};

export function Badge({
  tone = "neutral", children, className, icon: Icon, dot,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  icon?: LucideIcon;
  dot?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium leading-5", toneCls[tone], className)}>
      {Icon && <Icon className="size-3.5" />}
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

// ---------------- Avatar ----------------
const avatarColors = ["bg-[#e3f0fb] text-[#0a5f9c]", "bg-[#e3f7f8] text-[#027a80]", "bg-[#ecebf8] text-[#4a4fa0]", "bg-[#fdf1dd] text-[#9a5f00]", "bg-[#eef5e1] text-[#5a7a14]"];
export function Avatar({ name, size = 32, className }: { name: string; size?: number; className?: string }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase", avatarColors[h % avatarColors.length], className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

// ---------------- Progress ----------------
export function Progress({ value, className, tone = "info" }: { value: number; className?: string; tone?: "info" | "ok" | "warn" | "bad" | "navy" }) {
  const c = { info: "bg-blue-brand", ok: "bg-ok", warn: "bg-orange-brand", bad: "bg-bad", navy: "bg-navy-900" }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-subtle", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all", c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

// ---------------- Tabs ----------------
export function Tabs({
  value, onValueChange, tabs, children, className,
}: {
  value: string;
  onValueChange: (v: string) => void;
  tabs: { value: string; label: React.ReactNode; count?: number; icon?: LucideIcon }[];
  children: React.ReactNode;
  className?: string;
}) {
  const { dir } = useI18n();
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange} dir={dir} className={className}>
      <TabsPrimitive.List className="scroll-thin -mb-px flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <TabsPrimitive.Trigger
            key={t.value}
            value={t.value}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent px-3 pb-2.5 pt-1 text-sm font-medium text-muted transition-colors hover:text-ink data-[state=active]:border-navy-900 data-[state=active]:text-ink"
          >
            {t.icon && <t.icon className="size-4" />}
            {t.label}
            {t.count !== undefined && (
              <span className="rounded-full bg-subtle px-1.5 text-[11px] font-semibold text-ink-soft tabular">{t.count}</span>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {children}
    </TabsPrimitive.Root>
  );
}
export const TabPanel = ({ value, children, className }: { value: string; children: React.ReactNode; className?: string }) => (
  <TabsPrimitive.Content value={value} className={cn("pt-5 focus:outline-none", className)}>
    {children}
  </TabsPrimitive.Content>
);

// ---------------- Dropdown ----------------
export function Dropdown({
  trigger, children, align = "end", className,
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: "start" | "end" | "center";
  className?: string;
}) {
  const { dir } = useI18n();
  return (
    <DM.Root dir={dir} modal={false}>
      <DM.Trigger asChild>{trigger}</DM.Trigger>
      <DM.Portal>
        <DM.Content
          align={align}
          sideOffset={6}
          className={cn("z-50 min-w-[200px] rounded-lg border border-line bg-white p-1 shadow-pop data-[state=open]:animate-fade-in", className)}
        >
          {children}
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}
export function DropdownItem({
  children, onSelect, icon: Icon, tone, disabled,
}: {
  children: React.ReactNode;
  onSelect?: () => void;
  icon?: LucideIcon;
  tone?: "danger";
  disabled?: boolean;
}) {
  return (
    <DM.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        "flex cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 data-[highlighted]:bg-subtle",
        tone === "danger" ? "text-bad" : "text-ink"
      )}
    >
      {Icon && <Icon className="size-4 opacity-70" />}
      {children}
    </DM.Item>
  );
}
export const DropdownSeparator = () => <DM.Separator className="my-1 h-px bg-line" />;
export const DropdownLabel = ({ children }: { children: React.ReactNode }) => (
  <DM.Label className="px-2.5 py-1.5 text-xs font-medium text-muted">{children}</DM.Label>
);

// ---------------- Tooltip ----------------
export function Tooltip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <TooltipPrimitive.Root delayDuration={200}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content side={side} sideOffset={6} className="z-50 max-w-xs rounded-md bg-navy-900 px-2.5 py-1.5 text-xs text-white shadow-pop">
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
export const TooltipProvider = TooltipPrimitive.Provider;

// ---------------- Empty state ----------------
export function EmptyState({
  icon: Icon, title, description, action, className, compact,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "py-8" : "py-14", className)}>
      {Icon && (
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-subtle text-muted">
          <Icon className="size-5" />
        </div>
      )}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------------- Definition list ----------------
export function DL({ items, cols = 2, className }: { items: { label: React.ReactNode; value: React.ReactNode; full?: boolean }[]; cols?: 1 | 2 | 3; className?: string }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4", cols === 1 ? "grid-cols-1" : cols === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((it, i) => (
        <div key={i} className={cn("min-w-0", it.full && "sm:col-span-full")}>
          <dt className="text-xs text-muted">{it.label}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-ink">{it.value || <span className="text-muted">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-subtle", className)} />;
}

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-orange-brand", className)} aria-label={`${n} stars`}>
      {Array.from({ length: n }).map((_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="size-3.5 fill-current" aria-hidden>
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </span>
  );
}
