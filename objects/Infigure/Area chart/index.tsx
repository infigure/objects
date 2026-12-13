import * as d3 from "d3";
import React from "react";
import {
  formatNumber,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

const readText = (value: unknown, fallback = "") =>
  typeof value === "string" && value.trim().length > 0 ? value : fallback;
const readNumber = (value: unknown, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

type AreaChartRow = { series?: unknown; x?: unknown; y?: unknown };

type AreaChartProps = {
  data?: AreaChartRow[];
  width?: number;
  height?: number;
  lineWidth?: number;
  lineColor?: string;
  areaColor?: string;
  secondaryColor?: string;
  secondaryAreaColor?: string;
  gridColor?: string;
  axisColor?: string;
  format?: string;
};

const AreaChart = ({
  data,
  width,
  height,
  lineWidth = 2.5,
  lineColor = "#2563EB",
  areaColor = "rgba(37,99,235,0.18)",
  secondaryColor = "#0F766E",
  secondaryAreaColor = "rgba(15,118,110,0.18)",
  gridColor = "#E5E7EB",
  axisColor = "#475569",
  format = "number",
}: AreaChartProps) => {

  const rows = (Array.isArray(data) ? data : [])
    .map((row, index) => ({
      series: readText(row.series, "Series"),
      x: readText(row.x, `Point ${index + 1}`),
      y: readNumber(row.y, NaN),
    }))
    .filter((row) => row.x.length > 0 && Number.isFinite(row.y));

  // width/height reflect the block's actual on-canvas size, sourced live —
  // dragging a resize handle on canvas re-renders this component with new
  // values. The floors below only guard the brief window before a first
  // real measurement arrives.
  const boxWidth = Math.max(280, readNumber(width, 640));
  const boxHeight = Math.max(200, readNumber(height, 240));

  if (rows.length === 0) {
    return (
      <div
        style={{
          width: boxWidth,
          height: boxHeight,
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
  const innerWidth = Math.max(1, boxWidth - margin.left - margin.right);
  const innerHeight = Math.max(1, boxHeight - margin.top - margin.bottom);
  const x = d3.scalePoint().domain(xDomain).range([0, innerWidth]).padding(0.5);
  const y = d3
    .scaleLinear()
    .domain([0, yMax * 1.15])
    .nice(4)
    .range([innerHeight, 0]);
  const seriesColors = d3
    .scaleOrdinal<string, string>()
    .domain(grouped.map(([series]) => series))
    .range([lineColor, secondaryColor, "#A855F7", "#F59E0B"]);

  const area = d3
    .area<{ x: string; y: number }>()
    .x((row) => x(row.x) ?? 0)
    .y0(innerHeight)
    .y1((row) => y(row.y))
    .curve(d3.curveMonotoneX);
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
      width={boxWidth}
      height={boxHeight}
      viewBox={`0 0 ${boxWidth} ${boxHeight}`}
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

        {grouped.map(([series, seriesRows], index) => {
          const isPrimary = index === 0;
          const stroke = String(seriesColors(series));
          const fill = isPrimary ? areaColor : secondaryAreaColor;
          return (
            <g key={series}>
              <path d={area(seriesRows) ?? undefined} fill={fill} />
              <path
                d={line(seriesRows) ?? undefined}
                fill='none'
                stroke={stroke}
                strokeWidth={lineWidth}
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </g>
          );
        })}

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
};

AreaChart.infigureReactive = true;

export default withChartTheme(AreaChart);
