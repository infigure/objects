/*
 * What every chart reads its rows and numbers with: plain TypeScript, no
 * React, so a chart's drawing logic runs anywhere d3 does. Colours and type
 * come from the chart's theme (`./theme`), never from here.
 */

export type Row = Record<string, unknown>;

/** Cell data and available size for a reusable chart Object in a table. */
export type TableCellRendererContext<TRow extends Row = Row> = {
  row: TRow;
  value: unknown;
  width: number;
  height: number;
};

/** Source-level composition hook for any visual Object used in a table cell. */
export type TableCellRenderer<TRow extends Row = Row> = (
  context: TableCellRendererContext<TRow>
) => import("react").ReactNode;
export type FigureDatum = Row;

export const NUMERIC = { fontVariantNumeric: "tabular-nums" } as const;

/** Bound rows, whether they arrive as plain objects or as an Arrow table. */
export const toRows = (bound: unknown): Row[] => {
  if (Array.isArray(bound)) return bound as Row[];
  if (!bound || typeof bound !== "object") return [];
  const record = bound as Record<string, unknown>;
  if (typeof record.toArray === "function") {
    return (record.toArray() as Array<{ toJSON?: () => Row }>).map((row) =>
      typeof row.toJSON === "function" ? row.toJSON() : (row as Row)
    );
  }
  if (Array.isArray(record.rows)) return record.rows as Row[];
  // A metric arrives as its one row.
  if (record.mode === "row") return record.row ? [record.row as Row] : [];
  return [];
};

export const toNumber = (value: unknown) => {
  if (value === null || value === undefined || value === "") return NaN;
  const numeric = typeof value === "bigint" ? Number(value) : Number(value);
  return Number.isFinite(numeric) ? numeric : NaN;
};

export const toText = (value: unknown) =>
  value === null || value === undefined ? "" : String(value).trim();

/** How a chart writes its numbers: the `format` setting the basic charts share. */
export const NUMBER_FORMATS = ["number", "count", "compact", "percent", "usd", "compact-usd"] as const;
export type NumberFormat = (typeof NUMBER_FORMATS)[number];

const numberFormatters = new Map<string, Intl.NumberFormat>();

const numberFormatter = (format: NumberFormat, tick: boolean) => {
  const key = `${format}:${tick}`;
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    const options: Intl.NumberFormatOptions =
      format === "count"
        ? { maximumFractionDigits: 0 }
        : format === "compact"
          ? { notation: "compact", maximumFractionDigits: 1 }
          : format === "percent"
            ? { style: "percent", maximumFractionDigits: 1 }
            : format === "usd"
              ? { style: "currency", currency: "USD", maximumFractionDigits: tick ? 0 : 2 }
              : format === "compact-usd"
                ? { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }
                : { maximumFractionDigits: 2 };
    formatter = new Intl.NumberFormat("en-US", options);
    numberFormatters.set(key, formatter);
  }
  return formatter;
};

/**
 * A number written in one of `NUMBER_FORMATS`; anything else reads as
 * `number`. `percent` takes a ratio (0.12 is 12%). An axis tick drops the
 * cents a value keeps.
 */
export const formatNumber = (value: number, format?: unknown, options: { tick?: boolean } = {}) => {
  if (!Number.isFinite(value)) return "";
  const known = (NUMBER_FORMATS as readonly unknown[]).includes(format) ? (format as NumberFormat) : "number";
  return numberFormatter(known, Boolean(options.tick)).format(value);
};

/** A date from an ISO string, epoch milliseconds, epoch days or a Date. */
export const toDate = (value: unknown) => {
  if (value instanceof Date) return value;
  if (typeof value === "number" || typeof value === "bigint") {
    const numeric = Number(value);
    // Arrow's day-resolution dates arrive as days since the epoch.
    return new Date(Math.abs(numeric) < 1e6 ? numeric * 86_400_000 : numeric);
  }
  const text = toText(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return new Date(`${text}T00:00:00`);
  return new Date(text);
};

/** A list of names typed into a control: "Japan, United States". */
export const parseList = (value: unknown) =>
  toText(value)
    .split(/[,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean);

/** Spread labels that would overlap, keeping each as near its anchor as it can. */
export function dodge(
  anchors: number[],
  gap: number,
  min = -Infinity,
  max = Infinity
) {
  const order = anchors
    .map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value);
  const placed = order.map((entry) => entry.value);
  for (let pass = 0; pass < 60; pass += 1) {
    let moved = false;
    for (let i = 1; i < placed.length; i += 1) {
      const overlap = placed[i - 1] + gap - placed[i];
      if (overlap > 0.01) {
        placed[i - 1] -= overlap / 2;
        placed[i] += overlap / 2;
        moved = true;
      }
    }
    for (let i = 0; i < placed.length; i += 1)
      placed[i] = Math.min(max, Math.max(min, placed[i]));
    if (!moved) break;
  }
  const result = new Array<number>(anchors.length);
  order.forEach((entry, i) => {
    result[entry.index] = placed[i];
  });
  return result;
}

let measureContext: CanvasRenderingContext2D | null = null;

/** The width of a label, so margins can be sized to fit what they hold. */
export const measureText = (
  text: string,
  fontSize = 12,
  fontWeight: number | string = 400,
  font = "ui-sans-serif, system-ui, sans-serif"
) => {
  if (typeof document === "undefined") return text.length * fontSize * 0.58;
  measureContext ??= document.createElement("canvas").getContext("2d");
  if (!measureContext) return text.length * fontSize * 0.58;
  measureContext.font = `${fontWeight} ${fontSize}px ${font}`;
  return measureContext.measureText(text).width;
};

/** Axis labels at either end of a range align inward so they never clip. */
export const edgeAnchor = (position: number, extent: number, slack = 18) =>
  position < slack ? "start" : position > extent - slack ? "end" : "middle";

export const readNumber = (value: unknown, fallback = 0) => {
  const numeric = toNumber(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

export const readColor = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim().length > 0 ? value : fallback;

export const readText = (value: unknown, fallback = "") => {
  const text = toText(value);
  return text || fallback;
};
