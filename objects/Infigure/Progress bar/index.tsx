import React from "react";
import {
  NUMERIC,
  formatNumber,
  readText,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";

// A part of a whole as a bar: one row's label and value against a total. With
// no total bound, the bar measures the first row against the sum of all rows.

type ProgressBarProps = ChartProps & {
  /** The whole the bar measures against: a metric or a number. */
  total?: unknown;
  accent?: string;
  trackColor?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  barHeight?: number;
  radius?: number;
  showValues?: boolean;
};

const valueOf = (bound: unknown) => {
  if (bound && typeof bound === "object" && !Array.isArray(bound)) {
    const record = bound as Record<string, unknown>;
    if ("value" in record) return toNumber(record.value);
    if (record.mode === "row" && record.row && typeof record.row === "object") {
      return toNumber((record.row as Record<string, unknown>).value);
    }
  }
  return toNumber(bound);
};

function ProgressBar({
  data,
  total,
  accent = "",
  trackColor = "",
  format = "usd",
  barHeight = 8,
  radius = 6,
  showValues = true,
}: ProgressBarProps) {
  const ink = useInk();
  const rows = toRows(data);
  const first = rows[0];
  const label = readText(first?.label ?? first?.category ?? first?.name, "—");
  const value = toNumber(first?.value);
  const bound = valueOf(total);
  const whole = Number.isFinite(bound)
    ? bound
    : rows.reduce((sum, row) => sum + (Number.isFinite(toNumber(row.value)) ? toNumber(row.value) : 0), 0);
  const ready = Number.isFinite(value) && whole > 0;
  const share = ready ? Math.max(0, Math.min(1, value / whole)) : 0;
  return (
    <div
      style={{
        width: "100%",
        fontFamily: ink.font,
        color: ink.text,
        fontSize: 14,
        lineHeight: 1.4,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span style={{ color: ink.muted }}>{label}</span>
        <span style={{ ...NUMERIC, fontWeight: 600 }}>{ready ? `${Math.round(share * 100)}%` : "—"}</span>
      </div>
      <div
        role='meter'
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        style={{
          marginTop: 8,
          height: Math.max(2, barHeight),
          borderRadius: Math.max(0, radius),
          background: trackColor || ink.wash,
          overflow: "hidden",
        }}
      >
        <div style={{ width: `${share * 100}%`, height: "100%", borderRadius: Math.max(0, radius), background: accent || ink.accent }} />
      </div>
      {showValues ? (
        <div
          style={{
            ...NUMERIC,
            marginTop: 8,
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            color: ink.muted,
          }}
        >
          <span>{Number.isFinite(value) ? formatNumber(value, format) : "—"}</span>
          <span>{whole > 0 ? formatNumber(whole, format) : "—"}</span>
        </div>
      ) : null}
    </div>
  );
}

export default withChartTheme(ProgressBar);
