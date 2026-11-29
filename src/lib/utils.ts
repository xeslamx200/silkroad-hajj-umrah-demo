import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

let counter = 0;
export function uid(prefix = "") {
  counter = (counter + 1) % 1679616;
  return (
    prefix +
    Date.now().toString(36).slice(-5) +
    Math.random().toString(36).slice(2, 7) +
    counter.toString(36)
  );
}

export const DAY = 86_400_000;

/** yyyy-mm-dd in local time */
export function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDate(s: string) {
  // Treat bare dates as local midnight to avoid timezone drift
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(s);
}

export function addDays(s: string, n: number) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function daysBetween(a: string | Date, b: string | Date) {
  const da = typeof a === "string" ? parseDate(a) : a;
  const db = typeof b === "string" ? parseDate(b) : b;
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((ub - ua) / DAY);
}

/** Bilingual trip/group label such as "December 2026" / "ديسمبر 2026" */
export function monthLabel(date: string) {
  const d = parseDate(date);
  return {
    ar: new Intl.DateTimeFormat("ar-EG-u-nu-latn", { month: "long", year: "numeric" }).format(d),
    en: new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(d),
  };
}

export function todayIso() {
  return isoDate(new Date());
}

export function nowIso() {
  return new Date().toISOString();
}

export function sum<T>(arr: T[], f: (x: T) => number) {
  let s = 0;
  for (const x of arr) s += f(x);
  return s;
}

export function groupBy<T, K extends string>(arr: T[], f: (x: T) => K) {
  const out = {} as Record<K, T[]>;
  for (const x of arr) (out[f(x)] ||= []).push(x);
  return out;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "");
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Read a File into a compressed data URL (images) for demo-sized storage. */
export async function fileToStoredDataUrl(file: File, maxDim = 1100, quality = 0.72): Promise<string | undefined> {
  if (file.type.startsWith("image/")) {
    const src = await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  }
  // Keep only small non-image files (e.g. PDFs) to respect browser storage limits
  if (file.size <= 350_000) {
    return await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  return undefined;
}
