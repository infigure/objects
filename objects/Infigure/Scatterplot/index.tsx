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
import { fallbackOf, numberValue, textValue, leastSquares, PointTooltip } from "../Chart primitives/parts/basic";

/** Scatterplot: rows bound as `data`, every setting a prop of its own. */
type ScatterplotProps = ChartProps & {
  pointColor?: string;
  trendlineColor?: string;
  gridColor?: string;
  axisColor?: string;
  labelColor?: string;
  padding?: number;
  pointRadius?: number;
  xFormat?: string;
  format?: string;
  showTrendline?: boolean;
};

function Scatterplot({ data, width = 640, height = 360, theme: _theme,
  pointColor: pointColorSetting,
  trendlineColor: trendlineColorSetting,
  gridColor: gridColorSetting,
  axisColor: axisColorSetting,
  labelColor: labelColorSetting,
  padding: paddingSetting,
  pointRadius,
  xFormat,
  format,
  showTrendline,
}: ScatterplotProps) {
  const INK = useInk();
  const FALLBACK = fallbackOf(INK);
  const rows = React.useMemo(() => toRows(data), [data]);
  const [active, setActive] = useState<number | null>(null);
  const points = useMemo(
    () =>
      rows
        .map((row, index) => ({
          label: textValue(row.label),
          x: numberValue(row.x),
          y: numberValue(row.y),
          index,
        }))
        .filter(
          (
            row
          ): row is { label: string; x: number; y: number; index: number } =>
            row.x !== null && row.y !== null
        ),
    [rows]
  );
  const pointColor = readColor(pointColorSetting, FALLBACK.primary);
  const trendlineColor = readColor(trendlineColorSetting, FALLBACK.muted);
  const gridColor = readColor(gridColorSetting, FALLBACK.muted);
  const axisColor = readColor(axisColorSetting, FALLBACK.muted);
  const labelColor = readColor(labelColorSetting, FALLBACK.foreground);
  if (!points.length)
    return <Empty width={width} height={height} />;
  const padding = readNumber(paddingSetting, 24);
  const margin = {
    top: padding,
    right: padding,
    bottom: padding + 24,
    left: padding + 28,
  };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);
  const x = d3
    .scaleLinear()
    .domain(d3.extent(points, (point) => point.x) as [number, number])
    .nice()
    .range([0, innerWidth]);
  const y = d3
    .scaleLinear()
    .domain(d3.extent(points, (point) => point.y) as [number, number])
    .nice()
    .range([innerHeight, 0]);
  const radius = readNumber(pointRadius, 6);
  const slope = leastSquares(
    points.map((point) => [point.x, point.y] as [number, number])
  );
  const activePoint = active == null ? null : points[active];
  const formatX = (value: number, tick = false) => formatNumber(value, xFormat, { tick });
  const formatY = (value: number, tick = false) => formatNumber(value, format, { tick });
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: INK.font,
      }}
    >
      <svg width={width} height={height} role='img' aria-label='Scatterplot'>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {x.ticks(4).map((tick) => (
            <line
              key={`x-${tick}`}
              x1={x(tick)}
              x2={x(tick)}
              y1={0}
              y2={innerHeight}
              stroke={gridColor}
              strokeOpacity={0.18}
            />
          ))}
          {y.ticks(4).map((tick) => (
            <line
              key={`y-${tick}`}
              x1={0}
              x2={innerWidth}
              y1={y(tick)}
              y2={y(tick)}
              stroke={gridColor}
              strokeOpacity={0.18}
            />
          ))}
          {showTrendline !== false && slope ? (
            <line
              x1={x(slope[0][0])}
              y1={y(slope[0][1])}
              x2={x(slope[1][0])}
              y2={y(slope[1][1])}
              stroke={trendlineColor}
              strokeWidth={1.5}
              strokeDasharray='5 4'
            />
          ) : null}
          {points.map((point, index) => (
            <g
              key={point.index}
              tabIndex={0}
              role='img'
              aria-label={`${point.label || `Point ${index + 1}`}: ${formatX(point.x)}, ${formatY(point.y)}`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              style={{ outline: "none" }}
            >
              <circle
                cx={x(point.x)}
                cy={y(point.y)}
                r={radius}
                fill={pointColor}
                opacity={active == null || active === index ? 0.9 : 0.3}
              />
              {point.label ? (
                <text
                  x={x(point.x) + radius + 3}
                  y={y(point.y) + 4}
                  fill={labelColor}
                  fontSize={10}
                >
                  {point.label}
                </text>
              ) : null}
            </g>
          ))}
          {x.ticks(4).map((tick) => (
            <text
              key={`xl-${tick}`}
              x={x(tick)}
              y={innerHeight + 20}
              textAnchor='middle'
              fill={axisColor}
              fontSize={10}
            >
              {formatX(tick, true)}
            </text>
          ))}
          {y.ticks(4).map((tick) => (
            <text
              key={`yl-${tick}`}
              x={-8}
              y={y(tick) + 4}
              textAnchor='end'
              fill={axisColor}
              fontSize={10}
            >
              {formatY(tick, true)}
            </text>
          ))}
        </g>
      </svg>
      {activePoint ? (
        <PointTooltip
          title={activePoint.label || `Point ${activePoint.index + 1}`}
          value={`${formatX(activePoint.x)}, ${formatY(activePoint.y)}`}
          x={margin.left + x(activePoint.x)}
          y={margin.top + y(activePoint.y)}
          width={width}
          height={height}
          color={labelColor}
          mutedColor={axisColor}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(Scatterplot);
