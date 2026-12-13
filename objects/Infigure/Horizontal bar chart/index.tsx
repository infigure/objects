import React, { useMemo, useState } from "react";
import * as d3 from "d3";
import {
  Empty,
  formatNumber,
  readColor,
  readNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { fallbackOf, numberValue, textValue, fontFamilyOf, PointTooltip } from "../Chart primitives/parts/basic";

/** Horizontal bar chart: rows bound as `data`, every setting a prop of its own. */
type HorizontalBarChartProps = ChartProps & {
  axisColor?: string;
  labelColor?: string;
  fontSize?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  barGap?: number;
  xDomainPadding?: number;
  tickCount?: number;
  barColor?: string;
  valuePrefix?: string;
  format?: string;
  valueSuffix?: string;
  fontFamily?: string;
  showGrid?: boolean;
  fontWeight?: string;
  barRadius?: number;
  showValueLabels?: boolean;
  valueLabelGap?: number;
  showXAxis?: boolean;
  xAxisTitle?: string;
  showYAxis?: boolean;
  yAxisTitle?: string;
};

function HorizontalBarChart({ data, width = 640, height = 360, theme: _theme,
  axisColor: axisColorSetting,
  labelColor: labelColorSetting,
  fontSize: fontSizeSetting,
  marginTop,
  marginRight,
  marginBottom,
  marginLeft,
  barGap,
  xDomainPadding,
  tickCount,
  barColor,
  valuePrefix,
  format: formatSetting,
  valueSuffix,
  fontFamily,
  showGrid,
  fontWeight,
  barRadius,
  showValueLabels,
  valueLabelGap,
  showXAxis,
  xAxisTitle,
  showYAxis,
  yAxisTitle,
}: HorizontalBarChartProps) {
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
  const axisColor = readColor(axisColorSetting, FALLBACK.muted);
  const labelColor = readColor(labelColorSetting, FALLBACK.foreground);
  if (!bars.length)
    return <Empty width={width} height={height} />;
  const fontSize = readNumber(fontSizeSetting, 12);
  const margin = {
    top: readNumber(marginTop, 12),
    right: readNumber(marginRight, 20),
    bottom: readNumber(marginBottom, 24),
    left: readNumber(marginLeft, 110),
  };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);
  const y = d3
    .scaleBand()
    .domain(bars.map((bar) => bar.category))
    .range([0, innerHeight])
    .padding(readNumber(barGap, 0.24));
  const max = Math.max(1, d3.max(bars, (bar) => bar.value) ?? 1);
  const x = d3
    .scaleLinear()
    .domain([0, max * Math.max(1, readNumber(xDomainPadding, 1.15))])
    .nice(Math.round(readNumber(tickCount, 4)))
    .range([0, innerWidth]);
  const color = readColor(barColor, FALLBACK.primary);
  const format = (value: number, tick = false) =>
    `${textValue(valuePrefix)}${formatNumber(value, formatSetting, { tick })}${textValue(valueSuffix)}`;
  const activeBar = active == null ? null : bars[active];
  const svgFont = fontFamilyOf(fontFamily, INK);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: svgFont,
      }}
    >
      <svg
        width={width}
        height={height}
        role='img'
        aria-label='Horizontal bar chart'
      >
        <g transform={`translate(${margin.left},${margin.top})`}>
          {showGrid !== false
            ? x
                .ticks(Math.round(readNumber(tickCount, 4)))
                .filter((tick) => tick > 0)
                .map((tick) => (
                  <line
                    key={tick}
                    x1={x(tick)}
                    x2={x(tick)}
                    y1={0}
                    y2={innerHeight}
                    stroke={axisColor}
                    strokeOpacity={0.18}
                  />
                ))
            : null}
          {bars.map((bar, index) => {
            const yPosition = y(bar.category) ?? 0;
            const focused = active === index;
            return (
              <g
                key={`${bar.category}-${index}`}
                transform={`translate(0,${yPosition})`}
                tabIndex={0}
                role='img'
                aria-label={`${bar.category}: ${format(bar.value)}`}
                onPointerEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                onBlur={() => setActive(null)}
                style={{ outline: "none" }}
              >
                <text
                  x={-8}
                  y={y.bandwidth() / 2}
                  dy='.35em'
                  textAnchor='end'
                  fill={axisColor}
                  fontSize={fontSize}
                  fontWeight={(fontWeight as string) ?? "500"}
                >
                  {bar.category}
                </text>
                <rect
                  width={x(bar.value)}
                  height={y.bandwidth()}
                  rx={Math.min(
                    readNumber(barRadius, 6),
                    y.bandwidth() / 2
                  )}
                  fill={color}
                  opacity={active == null || focused ? 1 : 0.4}
                />
                {showValueLabels !== false ? (
                  <text
                    x={Math.min(
                      innerWidth,
                      x(bar.value) + readNumber(valueLabelGap, 8)
                    )}
                    y={y.bandwidth() / 2}
                    dy='.35em'
                    fill={labelColor}
                    fontSize={fontSize - 1}
                  >
                    {format(bar.value)}
                  </text>
                ) : null}
              </g>
            );
          })}
          {showXAxis !== false ? (
            <g transform={`translate(0,${innerHeight})`}>
              {x
                .ticks(Math.round(readNumber(tickCount, 4)))
                .map((tick) => (
                  <text
                    key={tick}
                    x={x(tick)}
                    y={18}
                    textAnchor='middle'
                    fill={axisColor}
                    fontSize={fontSize - 1}
                  >
                    {format(tick, true)}
                  </text>
                ))}
              {textValue(xAxisTitle) ? (
                <text
                  x={innerWidth / 2}
                  y={margin.bottom - 4}
                  textAnchor='middle'
                  fill={axisColor}
                  fontSize={fontSize - 1}
                >
                  {textValue(xAxisTitle)}
                </text>
              ) : null}
            </g>
          ) : null}
          {showYAxis !== false && textValue(yAxisTitle) ? (
            <text
              transform={`translate(${-margin.left + 14},${innerHeight / 2}) rotate(-90)`}
              textAnchor='middle'
              fill={axisColor}
              fontSize={fontSize - 1}
            >
              {textValue(yAxisTitle)}
            </text>
          ) : null}
        </g>
      </svg>
      {activeBar ? (
        <PointTooltip
          title={activeBar.category}
          value={format(activeBar.value)}
          x={margin.left + x(activeBar.value)}
          y={margin.top + (y(activeBar.category) ?? 0)}
          width={width}
          height={height}
          color={labelColor}
          mutedColor={axisColor}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(HorizontalBarChart);
