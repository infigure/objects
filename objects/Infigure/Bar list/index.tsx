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

// A ranked list: each row's name on its bar, its value beside it. Rows keep
// the order they are bound in.

type BarListProps = ChartProps & {
  barColor?: string;
  trackColor?: string;
  textColor?: string;
  valueColor?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  padding?: number;
  rowGap?: number;
  fontSize?: number;
  barHeight?: number;
  showValue?: boolean;
};

function BarList({
  data,
  barColor = "",
  trackColor = "",
  textColor = "",
  valueColor = "",
  format = "number",
  padding = 16,
  rowGap = 10,
  fontSize = 13,
  barHeight = 22,
  showValue = true,
}: BarListProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const rows = toRows(data)
    .map((row) => ({ name: readText(row.name ?? row.label ?? row.category), value: toNumber(row.value) }))
    .filter((row) => row.name.length > 0 && Number.isFinite(row.value));
  const max = Math.max(1, ...rows.map((row) => Math.abs(row.value)));
  const bar = barColor || ink.accent;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        padding: Math.max(0, padding),
        display: "flex",
        flexDirection: "column",
        gap: Math.max(2, rowGap),
        fontFamily: ink.font,
        fontSize: Math.max(10, fontSize),
        overflow: "auto",
      }}
    >
      {rows.length === 0 ? (
        <div style={{ color: ink.muted }}>Connect rows with a name and a value.</div>
      ) : (
        rows.map((row, index) => {
          const share = Math.max(2, (Math.abs(row.value) / max) * 100);
          const focused = active === index;
          return (
            <div
              key={`${row.name}-${index}`}
              tabIndex={0}
              role='img'
              aria-label={`${row.name}: ${formatNumber(row.value, format)}`}
              onPointerEnter={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              style={{ display: "flex", alignItems: "center", gap: 12, outline: "none" }}
            >
              <div
                style={{
                  flex: 1,
                  position: "relative",
                  height: Math.max(12, barHeight),
                  borderRadius: 4,
                  background: trackColor || ink.wash,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: "0 auto 0 0",
                    width: `${share}%`,
                    background: bar,
                    opacity: active == null || focused ? 1 : 0.55,
                    borderRadius: 4,
                    transition: "opacity 120ms ease",
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    left: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    maxWidth: "90%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontWeight: 500,
                    color: textColor || ink.text,
                  }}
                >
                  {row.name}
                </span>
              </div>
              {showValue ? (
                <span style={{ ...NUMERIC, minWidth: 48, textAlign: "right", fontWeight: 600, color: valueColor || ink.text }}>
                  {formatNumber(row.value, format)}
                </span>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}

export default withChartTheme(BarList);
