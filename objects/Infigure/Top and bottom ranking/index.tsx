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

type RankedBarsTopBottomProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  topColor?: string;
  bottomColor?: string;
  neutralColor?: string;
  labelColor?: string;
  valueColor?: string;
  topCount?: number;
  padding?: number;
  rowGap?: number;
  labelWidth?: number;
  badgeSize?: number;
};

function RankedBarsTopBottom({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  topColor: topColorParam = "",
  bottomColor: bottomColorParam = "#DC2626",
  neutralColor: neutralColorParam = "",
  labelColor: labelColorParam = "",
  valueColor: valueColorParam = "",
  topCount: topCountParam = 3,
  padding: paddingParam,
  rowGap: rowGapParam = 10,
  labelWidth: labelWidthParam = 148,
  badgeSize: badgeSizeParam = 22,
}: RankedBarsTopBottomProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const rows = toRows(data)
    .map((row, index) => ({
      category:
        toText(row.category ?? row.label ?? row.Category ?? row.Label) ||
        "Item " + (index + 1),
      value: toNumber(row.value ?? row.score ?? row.metric ?? row.Value),
    }))
    .filter((row) => Number.isFinite(row.value));
  const width = Math.max(280, toNumber(widthParam) || 640);
  const height = Math.max(180, toNumber(heightParam) || 320);
  const padding = Math.max(12, toNumber(paddingParam) || 12);
  const rowGap = Math.max(4, toNumber(rowGapParam) || 10);
  const labelWidth = Math.max(
    120,
    Math.min(220, toNumber(labelWidthParam) || 148)
  );
  const badgeSize = Math.max(16, toNumber(badgeSizeParam) || 22);
  const topCount = Math.max(1, Math.round(toNumber(topCountParam) || 3));
  const topColor = topColorParam || ink.accent;
  const bottomColor = bottomColorParam || "#DC2626";
  const neutralColor = neutralColorParam || ink.context;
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
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const top = new Set(sorted.slice(0, topCount).map((row) => row.category));
  const bottom = new Set(
    sorted
      .slice(Math.max(0, sorted.length - topCount))
      .map((row) => row.category)
  );
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const chartWidth = Math.max(1, w - 8);
          const rowHeight = h / sorted.length;
          const barX = labelWidth + badgeSize + 18;
          const barWidth = Math.max(40, chartWidth - barX - 50);
          const maxValue = Math.max(1, d3.max(sorted, (row) => row.value) ?? 1);
          const active = hover == null ? null : sorted[hover];
          const fillFor = (row: { category: string }) =>
            top.has(row.category)
              ? topColor
              : bottom.has(row.category)
                ? bottomColor
                : neutralColor;
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label='Top and bottom ranking'
              >
                {sorted.map((row, index) => {
                  const y = index * rowHeight + rowGap / 2;
                  const barHeight = Math.max(12, rowHeight - rowGap);
                  const fill = fillFor(row);
                  const focused = hover === index;
                  return (
                    <g
                      key={row.category + index}
                      opacity={hover == null || focused ? 1 : 0.42}
                    >
                      <circle
                        cx={badgeSize / 2}
                        cy={y + barHeight / 2}
                        r={badgeSize / 2}
                        fill={
                          top.has(row.category) || bottom.has(row.category)
                            ? fill
                            : ink.wash
                        }
                      />
                      <text
                        x={badgeSize / 2}
                        y={y + barHeight / 2 + 4}
                        textAnchor='middle'
                        fill={
                          top.has(row.category) || bottom.has(row.category)
                            ? "#fff"
                            : valueColor
                        }
                        fontSize={11}
                        fontWeight={700}
                      >
                        {index + 1}
                      </text>
                      <text
                        x={badgeSize + 12}
                        y={y + barHeight / 2 + 4}
                        fill={labelColor}
                        fontSize={12}
                        fontWeight={600}
                      >
                        {row.category.length > 24
                          ? row.category.slice(0, 23) + "…"
                          : row.category}
                      </text>
                      <rect
                        x={barX}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx={barHeight / 2}
                        fill={ink.wash}
                      />
                      <rect
                        x={barX}
                        y={y}
                        width={Math.max(1, (row.value / maxValue) * barWidth)}
                        height={barHeight}
                        rx={barHeight / 2}
                        fill={fill}
                        tabIndex={0}
                        role='img'
                        aria-label={
                          row.category + ": " + d3.format(",.2f")(row.value)
                        }
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <text
                        x={barX + barWidth + 10}
                        y={y + barHeight / 2 + 4}
                        fill={valueColor}
                        fontSize={12}
                        fontWeight={600}
                      >
                        {d3.format(",.0f")(row.value)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={
                    barX +
                    Math.min(barWidth, (active.value / maxValue) * barWidth)
                  }
                  y={(hover ?? 0) * rowHeight + rowHeight / 2}
                  bounds={{ width: w, height: h }}
                  title={active.category}
                  rows={[
                    {
                      label: "Score",
                      value: d3.format(",.2f")(active.value),
                      color: fillFor(active),
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Rank",
                      value: String((hover ?? 0) + 1) + " of " + sorted.length,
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

export default withChartTheme(RankedBarsTopBottom);
