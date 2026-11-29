"use client";
import * as React from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar,
} from "recharts";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Categorical order validated with the dataviz palette checker (light surface)
export const CHART = ["#0184d8", "#e08a00", "#5560b8", "#029aa3", "#7a9f28"] as const;
const GRID = "#e9ecf3";
const AXIS = "#8a91a8";

function TooltipBox({ title, rows }: { title: React.ReactNode; rows: { color: string; label: React.ReactNode; value: React.ReactNode }[] }) {
  return (
    <div className="min-w-[180px] rounded-lg border border-line bg-white px-3 py-2.5 text-xs shadow-pop">
      <p className="mb-1.5 font-semibold text-ink">{title}</p>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-ink-soft">
            <span className="h-0.5 w-3 rounded-full" style={{ background: r.color }} />
            {r.label}
          </span>
          <span className="font-semibold text-ink tabular">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { color: string; label: React.ReactNode }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-ink-soft">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <span className="h-[3px] w-4 rounded-full" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

export interface SeriesDef { key: string; label: string; color: string }

/** Multi-series line chart over months (same unit only — never dual axis) */
export function MonthlyLines({ data, series, height = 260, money = true }: { data: Record<string, number | string>[]; series: SeriesDef[]; height?: number; money?: boolean }) {
  const { fmt, dir } = useI18n();
  const rtl = dir === "rtl";
  const f = (v: number) => (money ? fmt.money(v) : fmt.number(v));
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: rtl ? 4 : 12, left: rtl ? 12 : 4, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="month" reversed={rtl} tickFormatter={(m) => fmt.month(String(m))} tick={{ fill: AXIS, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis orientation={rtl ? "right" : "left"} tickFormatter={(v) => fmt.compact(Number(v))} tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} width={rtl ? 66 : 52} />
          <Tooltip
            cursor={{ stroke: "#c3c9d8", strokeDasharray: "3 3" }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <TooltipBox
                  title={fmt.monthLong(String(label))}
                  rows={series.map((s) => ({ color: s.color, label: s.label, value: f(Number(payload.find((p) => p.dataKey === s.key)?.value ?? 0)) }))}
                />
              ) : null
            }
          />
          {series.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series monthly bars */
export function MonthlyBars({ data, label, color = CHART[0], height = 220, money }: { data: { month: string; value: number }[]; label: string; color?: string; height?: number; money?: boolean }) {
  const { fmt, dir } = useI18n();
  const rtl = dir === "rtl";
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: rtl ? 4 : 8, left: rtl ? 8 : 4, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="month" reversed={rtl} tickFormatter={(m) => fmt.month(String(m))} tick={{ fill: AXIS, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} interval="preserveStartEnd" minTickGap={12} />
          <YAxis orientation={rtl ? "right" : "left"} allowDecimals={false} tickFormatter={(v) => (money ? fmt.compact(Number(v)) : fmt.number(Number(v)))} tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            cursor={{ fill: "rgba(4,17,61,0.04)" }}
            content={({ active, payload, label: l }) =>
              active && payload?.length ? (
                <TooltipBox title={fmt.monthLong(String(l))} rows={[{ color, label, value: money ? fmt.money(Number(payload[0].value)) : fmt.number(Number(payload[0].value)) }]} />
              ) : null
            }
          />
          <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Ranked horizontal bars rendered in HTML — RTL-friendly labels, hover tooltip via title */
export function RankBars({
  items, color = CHART[0], format, className,
}: {
  items: { label: React.ReactNode; value: number; sub?: React.ReactNode; href?: string }[];
  color?: string;
  format: (v: number) => string;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={cn("space-y-3", className)}>
      {items.map((it, i) => (
        <li key={i} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate text-ink">{it.label}</span>
            <span className="shrink-0 font-semibold text-ink tabular">{format(it.value)}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-subtle" title={format(it.value)}>
            <div className="h-full rounded-full transition-all group-hover:opacity-85" style={{ width: `${(it.value / max) * 100}%`, background: color }} />
          </div>
          {it.sub && <p className="mt-1 text-[11px] text-muted">{it.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Proportion bar for status distributions (status colors + labels, never color alone) */
export function StackedShare({ items }: { items: { key: string; label: React.ReactNode; value: number; color: string; icon?: React.ReactNode }[] }) {
  const { fmt } = useI18n();
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full">
        {items.filter((i) => i.value > 0).map((i) => (
          <div key={i.key} title={`${fmt.number(i.value)}`} style={{ width: `${(i.value / total) * 100}%`, background: i.color }} />
        ))}
      </div>
      <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.key} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-ink-soft">
              <span className="size-2.5 rounded-sm" style={{ background: i.color }} />
              {i.icon}
              {i.label}
            </span>
            <span className="inline-flex items-baseline gap-2 tabular">
              <span className="font-semibold text-ink">{fmt.number(i.value)}</span>
              <span className="text-xs text-muted" dir="ltr">{fmt.percent((i.value / total) * 100)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
