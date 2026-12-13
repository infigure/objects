import React from "react";
import { NUMERIC, formatNumber, toNumber, type NumberFormat } from "./core";
import { useInk } from "./theme";

/*
 * The value-and-change line every KPI is written with: a figure in one of the
 * shared number formats, and its change beside it, coloured by whether the
 * change is good. Tables and cards that show a figure draw it through these.
 */

export type ValueFormat = NumberFormat | "text";

/** A figure as the reader sees it: a number in its format, or text as it is. */
export const formatValue = (
  value: unknown,
  format: ValueFormat = "number",
  prefix = "",
  suffix = ""
) => {
  const numeric = toNumber(value);
  if (format === "text" || !Number.isFinite(numeric)) {
    const text = value === null || value === undefined ? "" : String(value).trim();
    return text ? `${prefix}${text}${suffix}` : "—";
  }
  return `${prefix}${formatNumber(numeric, format)}${suffix}`;
};

export function KpiValue({
  value,
  format = "number",
  prefix = "",
  suffix = "",
  size = 34,
  color,
  weight = 650,
}: {
  value: unknown;
  format?: ValueFormat;
  prefix?: string;
  suffix?: string;
  size?: number;
  color?: string;
  weight?: number;
}) {
  const ink = useInk();
  return (
    <span
      style={{
        ...NUMERIC,
        fontSize: size,
        lineHeight: 1.05,
        fontWeight: weight,
        letterSpacing: "-0.02em",
        color: color || ink.text,
      }}
    >
      {formatValue(value, format, prefix, suffix)}
    </span>
  );
}

export type ChangeFormat = "percent-points" | "ratio" | "number";

/** A change written with its sign: `+12.4%` from 12.4 or 0.124, `−3` from −3. */
export const formatChange = (change: number, format: ChangeFormat = "percent-points") => {
  if (!Number.isFinite(change)) return "";
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  const magnitude = Math.abs(change);
  if (format === "ratio") return `${sign}${formatNumber(magnitude, "percent")}`;
  if (format === "percent-points") return `${sign}${formatNumber(magnitude, "number")}%`;
  return `${sign}${formatNumber(magnitude, "number")}`;
};

export function ChangeLine({
  change,
  format = "percent-points",
  higherIsBetter = true,
  label,
  size = 13,
}: {
  change: unknown;
  format?: ChangeFormat;
  higherIsBetter?: boolean;
  /** What the change is measured against: "vs last month". */
  label?: string;
  size?: number;
}) {
  const ink = useInk();
  const numeric = toNumber(change);
  if (!Number.isFinite(numeric)) return null;
  const good = numeric === 0 ? null : (numeric > 0) === higherIsBetter;
  const color = good === null ? ink.muted : good ? ink.positive : ink.negative;
  return (
    <span style={{ ...NUMERIC, fontSize: size, lineHeight: 1.3, display: "inline-flex", gap: 6, alignItems: "baseline" }}>
      <span style={{ color, fontWeight: 600 }}>
        {numeric > 0 ? "▲ " : numeric < 0 ? "▼ " : ""}
        {formatChange(numeric, format)}
      </span>
      {label ? <span style={{ color: ink.muted }}>{label}</span> : null}
    </span>
  );
}
