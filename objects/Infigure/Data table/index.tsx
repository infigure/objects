import React from "react";
import type { TableCellRenderer } from "../Chart primitives/parts/core";
import {
  NUMERIC,
  parseList,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
  type Ink,
  type Row,
} from "../Chart primitives/parts/figure";

// Every column of the bound table: sorted by a click on its heading, filtered
// by a bound parameter's text, and paged. Numbers align
// right; custom cell renderers can compose any visual Object into a column.

type Parameter = { value?: unknown; setValue?: (value: unknown) => void };
type DataTableProps = ChartProps & {
  parameter?: Parameter;
  hidden?: string;
  barColumn?: string;
  cellRenderers?: Record<string, TableCellRenderer<Row>>;
  pageSize?: number;
  accent?: string;
};

type Sort = { key: string; direction: "asc" | "desc" } | null;

const WORDS: Record<string, string> = { gdp: "GDP", co2: "CO₂", id: "ID", mt: "Mt", bt: "bn t" };
const headingFor = (key: string) => {
  const text = key
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => WORDS[word.toLowerCase()] ?? word.toLowerCase())
    .join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const isNumericValue = (value: unknown) =>
  typeof value !== "boolean" && !(value instanceof Date) && Number.isFinite(toNumber(value));

const styles = (ink: Ink) => ({
  cell: { padding: "7px 12px", borderBottom: `1px solid ${ink.grid}`, verticalAlign: "middle" } as React.CSSProperties,
  head: {
    position: "sticky",
    top: 0,
    zIndex: 1,
    background: ink.surface,
    fontSize: 12,
    fontWeight: 600,
    borderBottom: `1px solid ${ink.rule}`,
    whiteSpace: "nowrap",
  } as React.CSSProperties,
  sortButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    border: 0,
    padding: 0,
    background: "none",
    font: "inherit",
    cursor: "pointer",
  } as React.CSSProperties,
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 10,
    fontSize: 12,
    color: ink.muted,
  } as React.CSSProperties,
  pageButton: (enabled: boolean): React.CSSProperties => ({
    border: `1px solid ${ink.grid}`,
    borderRadius: 6,
    padding: "4px 10px",
    background: ink.surface,
    font: "inherit",
    color: enabled ? ink.text : ink.faint,
    cursor: enabled ? "pointer" : "default",
  }),
});

function DataTable({
  data,
  width,
  height,
  parameter,
  hidden = "",
  barColumn = "",
  pageSize = 12,
  accent = "",
  cellRenderers = {},
}: DataTableProps) {
  const INK = useInk();
  const look = styles(INK);
  const barColor = accent || INK.accent;
  const rows = React.useMemo(() => toRows(data), [data]);
  const hiddenKeys = React.useMemo(() => new Set(parseList(hidden)), [hidden]);
  const keys = React.useMemo(() => {
    const seen: string[] = [];
    for (const row of rows.slice(0, 50)) for (const key of Object.keys(row)) if (!seen.includes(key)) seen.push(key);
    return seen.filter((key) => !hiddenKeys.has(key));
  }, [rows, hiddenKeys]);
  const numeric = React.useMemo(() => {
    const out = new Map<string, { format: Intl.NumberFormat; max: number }>();
    for (const key of keys) {
      const values = rows.map((row) => row[key]).filter((value) => value !== null && value !== undefined && value !== "");
      if (values.length === 0 || !values.every((value) => Number.isFinite(toNumber(value)))) continue;
      const decimals = Math.min(2, Math.max(0, ...values.map((value) => (String(value).split(".")[1] ?? "").length)));
      out.set(key, {
        format: new Intl.NumberFormat("en", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
        max: values.reduce<number>((maximum, value) => Math.max(maximum, toNumber(value)), -Infinity),
      });
    }
    return out;
  }, [rows, keys]);

  const [sort, setSort] = React.useState<Sort>(null);
  const [page, setPage] = React.useState(0);
  const query = String(parameter?.value ?? "").trim().toLowerCase();
  const perPage = Math.max(1, Math.round(pageSize));
  React.useEffect(() => setPage(0), [query, perPage, sort]);

  const filtered = React.useMemo(
    () =>
      query
        ? rows.filter((row) => keys.some((key) => String(row[key] ?? "").toLowerCase().includes(query)))
        : rows,
    [rows, keys, query]
  );
  const sorted = React.useMemo(() => {
    if (!sort) return filtered;
    const isNumber = numeric.has(sort.key);
    const direction = sort.direction === "asc" ? 1 : -1;
    const value = (row: Row) => (isNumber ? toNumber(row[sort.key]) : String(row[sort.key] ?? ""));
    return [...filtered].sort((a, b) => {
      const left = value(a);
      const right = value(b);
      // Missing values sort last, whichever way.
      const leftMissing = isNumber ? !Number.isFinite(left as number) : left === "";
      const rightMissing = isNumber ? !Number.isFinite(right as number) : right === "";
      if (leftMissing || rightMissing) return leftMissing === rightMissing ? 0 : leftMissing ? 1 : -1;
      return isNumber
        ? ((left as number) - (right as number)) * direction
        : String(left).localeCompare(String(right), undefined, { numeric: true }) * direction;
    });
  }, [filtered, sort, numeric]);
  const pages = Math.max(1, Math.ceil(sorted.length / perPage));
  const current = Math.min(page, pages - 1);
  const visible = sorted.slice(current * perPage, (current + 1) * perPage);
  const first = sorted.length === 0 ? 0 : current * perPage + 1;
  const last = Math.min(sorted.length, (current + 1) * perPage);

  const toggleSort = (key: string) =>
    setSort((now) =>
      !now || now.key !== key ? { key, direction: "asc" } : now.direction === "asc" ? { key, direction: "desc" } : null
    );

  const renderValue = (key: string, row: Row) => {
    const raw = row[key];
    const renderer = cellRenderers[key];
    if (renderer) {
      return (
        <span style={{ display: "block", width: "100%", minWidth: 112, height: 32 }}>
          {renderer({ row, value: raw, width: 112, height: 32 })}
        </span>
      );
    }
    const number = numeric.get(key);
    if (!number) return String(raw ?? "");
    const value = toNumber(raw);
    if (!Number.isFinite(value)) return <span style={{ color: INK.faint }}>–</span>;
    const text = number.format.format(value);
    if (key !== barColumn || number.max <= 0) return text;
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, justifyContent: "flex-end", width: "100%" }}>
        <span style={{ width: 56, height: 6, borderRadius: 3, background: INK.wash, overflow: "hidden", flex: "none" }}>
          <span
            style={{
              display: "block",
              height: "100%",
              width: `${Math.max(0, (value / number.max) * 100)}%`,
              background: barColor,
              borderRadius: 3,
            }}
          />
        </span>
        <span style={{ minWidth: 40 }}>{text}</span>
      </span>
    );
  };

  return (
    <div
      role='region'
      aria-label='Data table'
      tabIndex={0}
      style={{
        width: width ?? "100%",
        height: height ?? "100%",
        minWidth: 0,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        fontFamily: INK.font,
        color: INK.text,
      }}
    >
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, overflow: "auto" }}>
        <table style={{ width: "max-content", minWidth: "100%", borderCollapse: "separate", borderSpacing: 0, fontSize: 13 }}>
          <thead>
            <tr>
              {keys.map((key, index) => {
                const isNumeric = numeric.has(key);
                const direction = sort?.key === key ? sort.direction : null;
                return (
                  <th
                    key={key}
                    scope='col'
                    aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
                    style={{
                      ...look.cell,
                      ...look.head,
                      minWidth: isNumeric ? 144 : index === 0 ? 160 : 136,
                      textAlign: isNumeric ? "right" : "left",
                    }}
                  >
                    <button
                      type='button'
                      onClick={() => toggleSort(key)}
                      style={{
                        ...look.sortButton,
                        color: direction ? INK.text : INK.muted,
                        flexDirection: isNumeric ? "row-reverse" : "row",
                      }}
                    >
                      {headingFor(key)}
                      <svg width='8' height='10' viewBox='0 0 8 10' aria-hidden style={{ opacity: direction ? 1 : 0.35, flex: "none" }}>
                        <path d='M4 1 L7 4 H1 Z' fill={direction === "asc" ? INK.text : INK.faint} />
                        <path d='M4 9 L7 6 H1 Z' fill={direction === "desc" ? INK.text : INK.faint} />
                      </svg>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {keys.map((key, index) => {
                  const isNumeric = numeric.has(key);
                  return (
                    <td
                      key={key}
                      style={{
                        ...look.cell,
                        ...(isNumeric ? NUMERIC : null),
                        minWidth: isNumeric ? 144 : index === 0 ? 160 : 136,
                        textAlign: isNumeric ? "right" : "left",
                        fontWeight: index === 0 ? 500 : 400,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {renderValue(key, row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 ? (
          <div style={{ padding: "24px 0", textAlign: "center", color: INK.faint, fontSize: 13 }}>No matches</div>
        ) : null}
      </div>
      <div style={look.footer}>
        <span style={NUMERIC}>
          {first}–{last} of {sorted.length}
        </span>
        <span style={{ display: "inline-flex", gap: 4 }}>
          <button type='button' onClick={() => setPage(current - 1)} disabled={current === 0} style={look.pageButton(current > 0)}>
            Previous
          </button>
          <button
            type='button'
            onClick={() => setPage(current + 1)}
            disabled={current >= pages - 1}
            style={look.pageButton(current < pages - 1)}
          >
            Next
          </button>
        </span>
      </div>
    </div>
  );
}

export default withChartTheme(DataTable);
