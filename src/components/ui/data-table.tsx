"use client";
import * as React from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Search, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Input, Select, Checkbox } from "./form";
import { Button } from "./button";
import { EmptyState } from "./misc";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  headerClassName?: string;
  align?: "start" | "end" | "center";
}

export function DataTable<T>({
  rows, columns, getRowId, onRowClick, searchText, searchPlaceholder, toolbar, initialSort,
  pageSize: initialPageSize = 10, selectable, selected, onSelectedChange, empty, footer, initialQuery = "", className, dense,
}: {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  toolbar?: React.ReactNode;
  initialSort?: { key: string; dir: "asc" | "desc" };
  pageSize?: number;
  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  empty?: React.ReactNode;
  footer?: React.ReactNode;
  initialQuery?: string;
  className?: string;
  dense?: boolean;
}) {
  const { t, fmt, dir } = useI18n();
  const [q, setQ] = React.useState(initialQuery);
  const [sort, setSort] = React.useState(initialSort);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(initialPageSize);

  const filtered = React.useMemo(() => {
    if (!q.trim() || !searchText) return rows;
    const terms = q.trim().toLowerCase().split(/\s+/);
    return rows.filter((r) => {
      const s = searchText(r).toLowerCase();
      return terms.every((term) => s.includes(term));
    });
  }, [rows, q, searchText]);

  const sorted = React.useMemo(() => {
    if (!sort) return filtered;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return filtered;
    const sv = col.sortValue;
    return [...filtered].sort((a, b) => {
      const va = sv(a);
      const vb = sv(b);
      const r = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      return sort.dir === "asc" ? r : -r;
    });
  }, [filtered, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const visible = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const toggleSort = (key: string) => {
    setSort((s) => (!s || s.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : undefined));
  };

  const sel = new Set(selected ?? []);
  const allVisibleSelected = visible.length > 0 && visible.every((r) => sel.has(getRowId(r)));
  const toggleAll = () => {
    const ids = visible.map(getRowId);
    if (allVisibleSelected) onSelectedChange?.((selected ?? []).filter((id) => !ids.includes(id)));
    else onSelectedChange?.([...new Set([...(selected ?? []), ...ids])]);
  };

  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div className={cn("rounded-lg border border-line bg-white shadow-card", className)}>
      {(searchText || toolbar) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          {searchText && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder={searchPlaceholder ?? t("common.searchPlaceholder")}
                className="ps-8"
                aria-label={t("common.search")}
              />
            </div>
          )}
          {toolbar}
        </div>
      )}
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas/70">
              {selectable && (
                <th className="w-10 px-3 py-2.5">
                  <Checkbox checked={allVisibleSelected} onChange={toggleAll} />
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "whitespace-nowrap px-3 py-2.5 text-start text-xs font-semibold text-muted",
                    c.align === "end" && "text-end",
                    c.align === "center" && "text-center",
                    c.headerClassName
                  )}
                >
                  {c.sortValue ? (
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex cursor-pointer items-center gap-1 hover:text-ink">
                      {c.header}
                      {sort?.key === c.key ? (
                        sort.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />
                      ) : (
                        <ChevronsUpDown className="size-3 opacity-40" />
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const id = getRowId(r);
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={cn(
                    "border-b border-line/70 last:border-0 transition-colors",
                    onRowClick && "cursor-pointer hover:bg-navy-50/60",
                    sel.has(id) && "bg-info-bg/50"
                  )}
                >
                  {selectable && (
                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={sel.has(id)}
                        onChange={(v) => onSelectedChange?.(v ? [...(selected ?? []), id] : (selected ?? []).filter((x) => x !== id))}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        "px-3 align-middle text-ink",
                        dense ? "py-2" : "py-3",
                        c.align === "end" && "text-end tabular",
                        c.align === "center" && "text-center",
                        c.className
                      )}
                    >
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {visible.length === 0 &&
          (empty ?? <EmptyState icon={SearchX} title={t("common.noResults")} description={t("common.noResultsHint")} />)}
      </div>
      {footer}
      {sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-2.5 text-[13px] text-muted">
          <span className="tabular">
            {t("common.showing", {
              from: fmt.number(safePage * pageSize + 1),
              to: fmt.number(Math.min(sorted.length, (safePage + 1) * pageSize)),
              total: fmt.number(sorted.length),
            })}
          </span>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">{t("common.rowsPerPage")}</span>
            <Select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }} className="h-8 w-[72px] text-[13px]">
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </Select>
            <Button variant="outline" size="icon-sm" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} aria-label={t("common.previous")}>
              <Prev />
            </Button>
            <span className="tabular min-w-12 text-center">
              {fmt.number(safePage + 1)} / {fmt.number(pages)}
            </span>
            <Button variant="outline" size="icon-sm" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} aria-label={t("common.next")}>
              <Next />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
