import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type ArgumentBarsProps = ChartProps & {
  /** The longest a bar may be: a metric or a number. */
  max?: unknown;
  width?: number;
  height?: number;
  fontFamily?: string;
  padding?: number;
  rowGap?: number;
  barHeight?: number;
  barRadius?: number;
  labelWidth?: number;
  valueWidth?: number;
  columnGap?: number;
  labelFontSize?: number;
  labelFontWeight?: number;
  valueFontSize?: number;
  valueFontWeight?: number;
  barColor?: string;
  trackColor?: string;
  labelColor?: string;
  valueColor?: string;
};

function ArgumentBars({
  data,
  max,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  padding: paddingParam,
  rowGap: rowGapParam = 8,
  barHeight: barHeightParam = 16,
  barRadius: barRadiusParam = 999,
  labelWidth: labelWidthParam = 120,
  valueWidth: valueWidthParam = 44,
  columnGap: columnGapParam = 12,
  labelFontSize: labelFontSizeParam = 14,
  labelFontWeight: labelFontWeightParam = 500,
  valueFontSize: valueFontSizeParam = 14,
  valueFontWeight: valueFontWeightParam = 600,
  barColor: barColorParam = "",
  trackColor: trackColorParam = "",
  labelColor: labelColorParam = "",
  valueColor: valueColorParam = "",
}: ArgumentBarsProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const rows = toRows(data)
    .map((row, index) => ({
      category: toText(row.category ?? row.label) || "Item " + (index + 1),
      value: toNumber(row.value),
    }))
    .filter((row) => Number.isFinite(row.value));
  const width = Math.max(280, toNumber(widthParam) || 640);
  const height = Math.max(110, toNumber(heightParam) || 136);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const rowGap = Math.max(4, toNumber(rowGapParam) || 8);
  const barHeight = Math.max(8, toNumber(barHeightParam) || 16);
  const barRadius = Math.max(0, toNumber(barRadiusParam) || 999);
  const labelWidth = Math.max(72, toNumber(labelWidthParam) || 120);
  const valueWidth = Math.max(32, toNumber(valueWidthParam) || 44);
  const columnGap = Math.max(6, toNumber(columnGapParam) || 12);
  const maxInput = max;
  const inputMax =
    maxInput && typeof maxInput === "object" && !Array.isArray(maxInput)
      ? (maxInput as { value?: unknown }).value
      : maxInput;
  const maxValue = Math.max(
    1,
    toNumber(inputMax) || Math.max(...rows.map((row) => row.value), 1)
  );
  const barColor = barColorParam || ink.accent;
  const trackColor = trackColorParam || ink.wash;
  const labelColor = labelColorParam || ink.text;
  const valueColor = valueColorParam || ink.text;
  const [hover, setHover] = React.useState<number | null>(null);
  if (rows.length === 0)
    return (
      <div
        style={{
          width,
          height,
          display: "grid",
          placeItems: "center",
          color: labelColor,
          fontFamily,
          fontSize: 13,
        }}
      >
        Connect category and value rows.
      </div>
    );
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const rowHeight = Math.max(barHeight + rowGap, h / rows.length);
          const active = hover == null ? null : rows[hover];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              {rows.map((row, index) => {
                const y = index * rowHeight + (rowHeight - barHeight) / 2;
                const ratio = Math.max(0, Math.min(1, row.value / maxValue));
                return (
                  <div
                    key={row.category + index}
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: y,
                      height: barHeight,
                      display: "grid",
                      gridTemplateColumns:
                        labelWidth + "px minmax(0, 1fr) " + valueWidth + "px",
                      alignItems: "center",
                      columnGap,
                      opacity: hover == null || hover === index ? 1 : 0.42,
                    }}
                  >
                    <span
                      title={row.category}
                      style={{
                        color: labelColor,
                        fontSize: labelFontSizeParam,
                        fontWeight: labelFontWeightParam,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {row.category}
                    </span>
                    <div
                      style={{
                        height: barHeight,
                        borderRadius: barRadius,
                        background: trackColor,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        tabIndex={0}
                        role='img'
                        aria-label={
                          row.category + ": " + d3.format(",.2f")(row.value)
                        }
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                        style={{
                          width: ratio * 100 + "%",
                          height: "100%",
                          borderRadius: "inherit",
                          background: barColor,
                          transition: "width 420ms cubic-bezier(.2,.7,.2,1)",
                        }}
                      />
                    </div>
                    <span
                      style={{
                        color: valueColor,
                        fontSize: valueFontSizeParam,
                        fontWeight: valueFontWeightParam,
                        textAlign: "right",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {d3.format(",.0f")(row.value)}
                    </span>
                  </div>
                );
              })}
              {active ? (
                <Tooltip
                  ink={ink}
                  x={w * 0.66}
                  y={(hover ?? 0) * rowHeight + rowHeight / 2}
                  bounds={{ width: w, height: h }}
                  title={active.category}
                  rows={[
                    {
                      label: "Value",
                      value: d3.format(",.2f")(active.value),
                      color: barColor,
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Share of max",
                      value: d3.format(".0%")(active.value / maxValue),
                    },
                  ]}
                />
              ) : null}
            </div>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(ArgumentBars);
