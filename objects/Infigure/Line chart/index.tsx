import * as d3 from "d3";
import React from "react";
import {
  formatNumber,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type LineChartProps = {
  data?: unknown;
  width: number;
  height: number;
  lineColor?: string;
  secondaryColor?: string;
  gridColor?: string;
  axisColor?: string;
  pointColor?: string;
  pointStrokeColor?: string;
  padding?: number;
  lineWidth?: number;
  pointRadius?: number;
  format?: string;
  viewport?: { overflowX?: string };
};

const readText = (value: unknown, fallback = "") =>
  (typeof value === "string" && value.trim().length > 0) ||
  typeof value === "number"
    ? String(value)
    : fallback;
const readNumber = (value: unknown, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};
const readColor = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim().length > 0 ? value : fallback;

function LineChart({
  data,
  width: widthParam,
  height: heightParam,
  lineColor: lineColorParam = "#2563EB",
  secondaryColor: secondaryColorParam = "#0F766E",
  gridColor: gridColorParam = "#E5E7EB",
  axisColor: axisColorParam = "#475569",
  pointColor: pointColorParam = "#FFFFFF",
  pointStrokeColor: pointStrokeColorParam = "#2563EB",
  padding: paddingParam = 20,
  lineWidth: lineWidthParam = 2.5,
  pointRadius: pointRadiusParam = 3.5,
  format = "number",
  viewport,
}: LineChartProps) {

  const rows = (Array.isArray(data) ? data : [])
    .map((row, index) => ({
      series: readText(row.series ?? row.name ?? row.group, "Series"),
      x: readText(row.x ?? row.period ?? row.label),
      y: readNumber(row.y ?? row.value ?? row.metric, NaN),
    }))
    .filter((row) => row.x.length > 0 && Number.isFinite(row.y));

  const width = Math.max(280, widthParam);
  const height = Math.max(200, heightParam);
  const padding = Math.max(8, readNumber(paddingParam, 20));
  const lineWidth = Math.max(1, readNumber(lineWidthParam, 2.5));
  const pointRadius = Math.max(1, readNumber(pointRadiusParam, 3.5));
  const lineColor = readColor(lineColorParam, "#2563EB");
  const secondaryColor = readColor(secondaryColorParam, "#0F766E");
  const gridColor = readColor(gridColorParam, "#E5E7EB");
  const axisColor = readColor(axisColorParam, "#475569");
  const pointColor = readColor(pointColorParam, "#FFFFFF");
  const pointStrokeColor = readColor(pointStrokeColorParam, "#2563EB");

  if (rows.length === 0) {
    return (
      <div
        style={{
          width,
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: axisColor,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          fontSize: 13,
        }}
      >
        Connect x and y rows.
      </div>
    );
  }

  const grouped = Array.from(d3.group(rows, (row) => row.series).entries());

  const xDomain = Array.from(new Set(rows.map((row) => row.x)));
  const yMax = Math.max(1, ...rows.map((row) => row.y));
  const margin = { top: 20, right: 20, bottom: 42, left: 44 };
  const scrollX = viewport?.overflowX !== "clip";
  const chartWidth = scrollX
    ? Math.max(width, xDomain.length * 72 + margin.left + margin.right)
    : width;
  const innerWidth = Math.max(1, chartWidth - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);
  const x = d3.scalePoint().domain(xDomain).range([0, innerWidth]).padding(0.5);
  const y = d3
    .scaleLinear()
    .domain([0, yMax * 1.15])
    .nice(4)
    .range([innerHeight, 0]);
  const seriesColors = d3
    .scaleOrdinal()
    .domain(grouped.map(([series]) => series))
    .range([lineColor, secondaryColor, "#A855F7", "#F59E0B"]);

  const line = d3
    .line<{ x: string; y: number }>()
    .x((row) => x(row.x) ?? 0)
    .y((row) => y(row.y))
    .curve(d3.curveMonotoneX);

  return (
    <svg
      role='img'
      aria-label='Interactive data visualisation'
      tabIndex={0}
      width={chartWidth}
      height={height}
      viewBox={`0 0 ${chartWidth} ${height}`}
      style={{ display: "block", background: "transparent" }}
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {y
          .ticks(4)
          .filter((tick) => tick > 0)
          .map((tick) => (
            <g key={tick}>
              <line
                x1={0}
                x2={innerWidth}
                y1={y(tick)}
                y2={y(tick)}
                stroke={gridColor}
                strokeWidth={1}
              />
              <text
                x={-10}
                y={y(tick) + 4}
                textAnchor='end'
                fill={axisColor}
                fontSize={11}
                fontFamily='ui-sans-serif, system-ui, sans-serif'
              >
                {formatNumber(tick, format, { tick: true })}
              </text>
            </g>
          ))}

        {grouped.map(([series, seriesRows]) => (
          <g key={series}>
            <path
              d={line(seriesRows) ?? undefined}
              fill='none'
              stroke={String(seriesColors(series))}
              strokeWidth={lineWidth}
              strokeLinecap='round'
              strokeLinejoin='round'
            />
            {seriesRows.map((row) => (
              <circle
                key={`${series}-${row.x}`}
                cx={x(row.x)}
                cy={y(row.y)}
                r={pointRadius}
                fill={pointColor}
                stroke={String(seriesColors(series))}
                strokeWidth={2}
              />
            ))}
          </g>
        ))}

        <g transform={`translate(0,${innerHeight})`}>
          {xDomain.map((label) => (
            <text
              key={label}
              x={x(label) ?? 0}
              y={18}
              textAnchor='middle'
              fill={axisColor}
              fontSize={11}
              fontFamily='ui-sans-serif, system-ui, sans-serif'
            >
              {label}
            </text>
          ))}
        </g>
      </g>
    </svg>
  );
}

export default withChartTheme(LineChart);
