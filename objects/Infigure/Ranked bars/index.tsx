import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
  PlotArea,
  Tooltip,
  measureText,
  parseList,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

// Bars labelled directly — names on the left, values at the bar ends, no axis
// to read across. Two measures share one chart: switching between them
// re-ranks the rows, and each bar travels to its new place.

type RankedBarsProps = {
  data?: ReadonlyArray<{ label: string; primary: number; secondary?: number }>;
  width?: number;
  height?: number;
  primaryLabel?: string;
  primaryUnit?: string;
  secondaryLabel?: string;
  secondaryUnit?: string;
  highlight?: string;
  accent?: string;
  measure?: "primary" | "secondary";
  rowHeight?: number;
  viewport?: { overflowY?: "clip" | "auto" | "scroll" };
};

function RankedBars({
  data,
  width,
  height,
  primaryLabel = "Total",
  primaryUnit = " Mt",
  secondaryLabel = "Per person",
  secondaryUnit = " t",
  highlight = "China, United States, India",
  accent = "#4e79a7",
  measure: measureSetting = "primary",
  rowHeight: rowHeightParam = 24,
  viewport,
}: RankedBarsProps) {
  const INK = useInk();
  const measure = measureSetting === "secondary" ? "secondary" : "primary";
  const ink = INK;
  const [hover, setHover] = React.useState<string | null>(null);

  const rows = React.useMemo(
    () =>
      toRows(data)
        .map((row) => ({
          label: toText(row.label),
          primary: toNumber(row.primary),
          secondary: toNumber(row.secondary),
        }))
        .filter((row) => row.label && Number.isFinite(row.primary)),
    [data]
  );
  const hasSecondary = rows.some((row) => Number.isFinite(row.secondary));
  const active = hasSecondary ? measure : "primary";
  const value = (row: (typeof rows)[number]) =>
    active === "primary" ? row.primary : row.secondary;
  const unit = active === "primary" ? primaryUnit : secondaryUnit;
  const ranked = [...rows]
    .filter((row) => Number.isFinite(value(row)))
    .sort((a, b) => value(b) - value(a));
  const order = new Map(ranked.map((row, index) => [row.label, index]));
  const highlighted = new Set(parseList(highlight));
  const rowHeight = Math.max(18, Math.min(40, Number(rowHeightParam) || 24));
  const scrollY = viewport?.overflowY !== "clip";
  const format = (amount: number) =>
    Math.abs(amount) >= 100
      ? d3.format(",.0f")(amount)
      : d3.format(",.1f")(amount);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
      }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          if (ranked.length === 0) return null;
          const labelWidth = Math.min(
            w * 0.42,
            14 +
              Math.max(...rows.map((row) => measureText(row.label, 12.5, 500)))
          );
          const valueWidth =
            12 +
            measureText(
              `${format(d3.max(ranked, value) ?? 0)}${unit}`,
              12,
              600
            );
          const barSpace = Math.max(1, w - labelWidth - valueWidth);
          const x = d3
            .scaleLinear()
            .domain([0, d3.max(ranked, value) ?? 1])
            .range([0, barSpace]);
          const step = !scrollY
            ? Math.min(34, h / Math.max(1, ranked.length))
            : rowHeight;
          const contentHeight = !scrollY
            ? h
            : Math.max(h, step * ranked.length);
          const barHeight = Math.max(6, Math.min(20, step * 0.62));
          const hovered = rows.find((row) => row.label === hover) ?? null;
          return (
            <>
              <div
                style={{
                  position: "relative",
                  width: w,
                  height: contentHeight,
                  minHeight: h,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: labelWidth,
                    top: 0,
                    bottom: 0,
                    width: 1,
                    background: INK.rule,
                  }}
                />
                {rows.map((row) => {
                  const index = order.get(row.label);
                  if (index === undefined) return null;
                  const amount = value(row);
                  const emphasis =
                    highlighted.size === 0 || highlighted.has(row.label);
                  const dimmed = hover !== null && hover !== row.label;
                  return (
                    <div
                      key={row.label}
                      tabIndex={0}
                      onPointerEnter={() => setHover(row.label)}
                      onFocus={() => setHover(row.label)}
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        height: step,
                        transform: `translateY(${index * step}px)`,
                        transition: "transform 520ms cubic-bezier(.2,.7,.2,1)",
                        display: "flex",
                        alignItems: "center",
                        opacity: dimmed ? 0.45 : 1,
                      }}
                    >
                      <div
                        style={{
                          width: labelWidth - 12,
                          paddingRight: 12,
                          textAlign: "right",
                          fontSize: 12.5,
                          fontWeight: emphasis && highlighted.size ? 600 : 500,
                          color: INK.text,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.label}
                      </div>
                      <div
                        style={{
                          height: barHeight,
                          width: Math.max(1, x(amount)),
                          background: emphasis ? accent : "#b9c6d6",
                          borderRadius: "0 3px 3px 0",
                          transition:
                            "width 520ms cubic-bezier(.2,.7,.2,1), background 200ms",
                        }}
                      />
                      <div
                        style={{
                          paddingLeft: 7,
                          fontSize: 12,
                          fontWeight: 600,
                          color: emphasis ? INK.text : INK.muted,
                          whiteSpace: "nowrap",
                          ...NUMERIC,
                        }}
                      >
                        {format(amount)}
                        {index === 0 ? (
                          <span style={{ color: INK.faint, fontWeight: 400 }}>
                            {unit}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              {hovered ? (
                <Tooltip
                  ink={ink}
                  x={labelWidth + x(value(hovered)) + valueWidth - 8}
                  y={(order.get(hovered.label) ?? 0) * step + step / 2}
                  bounds={{ width: w, height: contentHeight }}
                  title={hovered.label}
                  rows={[
                    {
                      label: primaryLabel,
                      value: `${format(hovered.primary)}${primaryUnit}`,
                      strong: active === "primary",
                    },
                    ...(hasSecondary
                      ? [
                          {
                            label: secondaryLabel,
                            value: `${format(hovered.secondary)}${secondaryUnit}`,
                            strong: active === "secondary",
                          },
                        ]
                      : []),
                    {
                      label: "Rank",
                      value: `${(order.get(hovered.label) ?? 0) + 1} of ${ranked.length}`,
                    },
                  ]}
                />
              ) : null}
            </>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(RankedBars);
