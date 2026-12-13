import React, { useMemo, useState } from "react";
import * as d3 from "d3";
import {
  Empty,
  readColor,
  readNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { fallbackOf, numberValue, textValue, PointTooltip } from "../Chart primitives/parts/basic";

/** Column chart: rows bound as `data`, every setting a prop of its own. */
type VerticalBarChartProps = ChartProps & {
  barColor?: string;
  gridColor?: string;
  axisColor?: string;
  labelColor?: string;
  padding?: number;
  bottomPadding?: number;
  leftPadding?: number;
  fontSize?: number;
  pointRadius?: number;
};

function VerticalBarChart({ data, width = 640, height = 360, theme: _theme,
  barColor: barColorSetting,
  gridColor: gridColorSetting,
  axisColor: axisColorSetting,
  labelColor: labelColorSetting,
  padding: paddingSetting,
  bottomPadding,
  leftPadding,
  fontSize: fontSizeSetting,
  pointRadius,
}: VerticalBarChartProps) {
  const INK = useInk();
  const FALLBACK = fallbackOf(INK);
  const rows = React.useMemo(() => toRows(data), [data]);
  const [active, setActive] = useState<number | null>(null);
  const bars = useMemo(
    () =>
      rows
        .map((row, index) => ({
          category: textValue(row.category, `Item ${index + 1}`),
          value: numberValue(row.value),
        }))
        .filter(
          (row): row is { category: string; value: number } =>
            row.value !== null
        ),
    [rows]
  );
  const barColor = readColor(barColorSetting, FALLBACK.primary);
  const gridColor = readColor(gridColorSetting, FALLBACK.muted);
  const axisColor = readColor(axisColorSetting, FALLBACK.muted);
  const labelColor = readColor(labelColorSetting, FALLBACK.foreground);
  if (!bars.length)
    return <Empty width={width} height={height} />;
  const padding = readNumber(paddingSetting, 12);
  const bottom = readNumber(bottomPadding, 44);
  const left = readNumber(leftPadding, 44);
  const fontSize = readNumber(fontSizeSetting, 12);
  const plotHeight = Math.max(1, height - padding - bottom);
  const x = d3
    .scaleBand()
    .domain(bars.map((bar) => bar.category))
    .range([left, width - padding])
    .padding(0.24);
  const max = Math.max(1, d3.max(bars, (bar) => bar.value) ?? 1);
  const y = d3
    .scaleLinear()
    .domain([0, max])
    .nice(4)
    .range([plotHeight, padding]);
  const activeBar = active == null ? null : bars[active];
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: INK.font,
      }}
    >
      <svg width={width} height={height} role='img' aria-label='Column chart'>
        {y.ticks(4).map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={width - padding}
              y1={y(tick)}
              y2={y(tick)}
              stroke={gridColor}
              strokeOpacity={0.2}
            />
            <text
              x={left - 8}
              y={y(tick) + 4}
              textAnchor='end'
              fill={axisColor}
              fontSize={fontSize - 1}
            >
              {d3.format(",.0f")(tick)}
            </text>
          </g>
        ))}
        {bars.map((bar, index) => {
          const xPosition = x(bar.category) ?? left;
          const barWidth = x.bandwidth();
          const yPosition = y(bar.value);
          const focused = active === index;
          return (
            <g
              key={`${bar.category}-${index}`}
              tabIndex={0}
              role='img'
              aria-label={`${bar.category}: ${bar.value}`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              style={{ outline: "none" }}
            >
              <rect
                x={xPosition}
                y={yPosition}
                width={barWidth}
                height={Math.max(0, plotHeight - yPosition)}
                rx={Math.min(readNumber(pointRadius, 6), barWidth / 2)}
                fill={barColor}
                opacity={active == null || focused ? 1 : 0.4}
              />
              <text
                x={xPosition + barWidth / 2}
                y={plotHeight + 18}
                textAnchor='middle'
                fill={labelColor}
                fontSize={fontSize - 1}
              >
                {bar.category.length > 14
                  ? `${bar.category.slice(0, 13)}…`
                  : bar.category}
              </text>
            </g>
          );
        })}
        <line
          x1={left}
          x2={width - padding}
          y1={plotHeight}
          y2={plotHeight}
          stroke={axisColor}
          strokeOpacity={0.55}
        />
      </svg>
      {activeBar ? (
        <PointTooltip
          title={activeBar.category}
          value={d3.format(",.2f")(activeBar.value)}
          x={(x(activeBar.category) ?? left) + x.bandwidth() / 2}
          y={y(activeBar.value)}
          width={width}
          height={height}
          color={labelColor}
          mutedColor={axisColor}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(VerticalBarChart);
