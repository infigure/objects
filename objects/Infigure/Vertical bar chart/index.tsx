import React from "react";
import * as d3 from "d3";
import {
  NUMERIC,
  PlotArea,
  Tooltip,
  formatNumber,
  measureText,
  toNumber,
  toRows,
  toText,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type VerticalBarChartProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  barColor?: string;
  gridColor?: string;
  axisColor?: string;
  labelColor?: string;
  padding?: number;
  barRadius?: number;
  bottomPadding?: number;
  leftPadding?: number;
  fontSize?: number;
  format?: string;
};

function VerticalBarChart({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  barColor: barColorParam = "",
  gridColor: gridColorParam = "",
  axisColor: axisColorParam = "",
  labelColor: labelColorParam = "",
  padding: paddingParam,
  barRadius: barRadiusParam = 6,
  bottomPadding: bottomPaddingParam = 44,
  leftPadding: leftPaddingParam = 44,
  fontSize: fontSizeParam = 12,
  format = "number",
}: VerticalBarChartProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const rows = toRows(data)
    .map((row, index) => ({
      category:
        toText(row.category ?? row.label ?? row.Category) ||
        "Item " + (index + 1),
      value: toNumber(row.value ?? row.Value),
    }))
    .filter((row) => Number.isFinite(row.value));
  const width = Math.max(280, toNumber(widthParam) || 640);
  const height = Math.max(180, toNumber(heightParam) || 360);
  const padding = Math.max(12, toNumber(paddingParam) || 12);
  const bottomPadding = Math.max(34, toNumber(bottomPaddingParam) || 44);
  const leftPadding = Math.max(34, toNumber(leftPaddingParam) || 44);
  const barRadius = Math.max(0, toNumber(barRadiusParam) || 6);
  const fontSize = Math.max(10, toNumber(fontSizeParam) || 12);
  const barColor = barColorParam || ink.accent;
  const gridColor = gridColorParam || ink.grid;
  const axisColor = axisColorParam || ink.muted;
  const labelColor = labelColorParam || ink.text;
  const [hover, setHover] = React.useState<number | null>(null);

  if (rows.length === 0)
    return (
      <div
        style={{
          width,
          height,
          display: "grid",
          placeItems: "center",
          color: axisColor,
          fontFamily,
          fontSize,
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
          const labelSpace = Math.min(
            w * 0.42,
            Math.max(
              74,
              ...rows.map((row) => measureText(row.category, fontSize - 1, 500))
            ) + 12
          );
          const plotWidth = Math.max(1, w - leftPadding);
          const plotHeight = Math.max(1, h - bottomPadding);
          const x = d3
            .scaleBand()
            .domain(rows.map((row) => row.category))
            .range([leftPadding, w])
            .padding(0.24);
          const maxValue = Math.max(1, d3.max(rows, (row) => row.value) ?? 1);
          const y = d3
            .scaleLinear()
            .domain([0, maxValue])
            .nice(4)
            .range([plotHeight, 0]);
          const ticks = y.ticks(4);
          const active = hover == null ? null : rows[hover];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label='Vertical bar chart'
              >
                {ticks.map((tick) => (
                  <g key={tick}>
                    <line
                      x1={leftPadding}
                      x2={w}
                      y1={y(tick)}
                      y2={y(tick)}
                      stroke={gridColor}
                      strokeOpacity={0.8}
                    />
                    <text
                      x={leftPadding - 10}
                      y={y(tick) + 4}
                      textAnchor='end'
                      fill={axisColor}
                      fontSize={fontSize - 1}
                      style={NUMERIC}
                    >
                      {formatNumber(tick, format, { tick: true })}
                    </text>
                  </g>
                ))}
                <line
                  x1={leftPadding}
                  x2={w}
                  y1={plotHeight}
                  y2={plotHeight}
                  stroke={axisColor}
                  strokeOpacity={0.55}
                />
                {rows.map((row, index) => {
                  const xPos = x(row.category) ?? leftPadding;
                  const barWidth = x.bandwidth();
                  const yPos = y(row.value);
                  const isActive = hover === index;
                  return (
                    <g key={row.category + "-" + index}>
                      <rect
                        x={xPos}
                        y={yPos}
                        width={barWidth}
                        height={Math.max(0, plotHeight - yPos)}
                        rx={Math.min(barRadius, barWidth / 2)}
                        fill={barColor}
                        opacity={hover == null || isActive ? 1 : 0.35}
                        tabIndex={0}
                        role='img'
                        aria-label={
                          row.category + ": " + formatNumber(row.value, format)
                        }
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <text
                        x={xPos + barWidth / 2}
                        y={plotHeight + 17}
                        textAnchor='middle'
                        fill={labelColor}
                        fontSize={fontSize - 1}
                      >
                        {row.category.length > 14
                          ? row.category.slice(0, 13) + "…"
                          : row.category}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={(x(active.category) ?? leftPadding) + x.bandwidth() / 2}
                  y={y(active.value)}
                  bounds={{ width: w, height: h }}
                  title={active.category}
                  rows={[
                    {
                      label: "Value",
                      value: formatNumber(active.value, format),
                      color: barColor,
                      mark: "square",
                      strong: true,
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

export default withChartTheme(VerticalBarChart);
