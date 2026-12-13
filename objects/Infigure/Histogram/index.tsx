import * as d3 from "d3";
import React from "react";
import { withChartTheme } from "../Chart primitives/parts/figure";

type HistogramProps = {
  data?: unknown;
  width: number;
  height: number;
  barColor?: string;
  gridColor?: string;
  axisColor?: string;
  binCount?: number;
  padding?: number;
};

const readNumber = (value: unknown, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};
const readColor = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim().length > 0 ? value : fallback;

function HistogramDistribution({
  data,
  width,
  height,
  barColor = "#2563EB",
  gridColor = "#E5E7EB",
  axisColor = "#475569",
  binCount = 6,
  padding = 20,
}: HistogramProps) {

  const values = (Array.isArray(data) ? data : [])
    .map((row) =>
      readNumber(
        row.value ?? row.values ?? row.x ?? row.metric ?? row.life_expectancy,
        NaN
      )
    )
    .filter((v) => Number.isFinite(v));

  const boxWidth = Math.max(280, width);
  const boxHeight = Math.max(200, height);
  const paddingValue = Math.max(8, readNumber(padding, 20));
  const binCountValue = Math.max(2, Math.round(readNumber(binCount, 6)));

  if (values.length === 0) {
    return (
      <div
        style={{
          width: boxWidth,
          height: boxHeight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: readColor(axisColor, "#475569"),
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          fontSize: 13,
        }}
      >
        Connect numeric values.
      </div>
    );
  }

  const margin = { top: 20, right: 20, bottom: 34, left: 36 };
  const innerWidth = Math.max(1, boxWidth - margin.left - margin.right);
  const innerHeight = Math.max(1, boxHeight - margin.top - margin.bottom);
  const domain: [number, number] = [d3.min(values) ?? 0, d3.max(values) ?? 1];
  const x = d3
    .scaleLinear()
    .domain(domain)
    .nice(binCountValue)
    .range([0, innerWidth]);
  const bins = d3
    .bin<number, number>()
    .domain(domain)
    .thresholds(binCountValue)(values) as Array<{
    x0?: number;
    x1?: number;
    length: number;
  }>;
  const y = d3
    .scaleLinear()
    .domain([0, Math.max(...bins.map((bin) => bin.length), 1)])
    .nice(4)
    .range([innerHeight, 0]);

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
        {bins.map((bin, i) => (
          <rect
            key={i}
            x={x(bin.x0 ?? 0)}
            y={y(bin.length)}
            width={Math.max(
              0,
              (x(bin.x1 ?? 0) ?? 0) - (x(bin.x0 ?? 0) ?? 0) - 1
            )}
            height={innerHeight - y(bin.length)}
            fill={readColor(barColor, "#2563EB")}
            rx={3}
          />
        ))}

        {x.ticks(4).map((tick) => (
          <g
            key={`x-${tick}`}
            transform={`translate(${x(tick)},${innerHeight})`}
          >
            <line y2={6} stroke={readColor(axisColor, "#475569")} />
            <text
              y={18}
              textAnchor='middle'
              fill={readColor(axisColor, "#475569")}
              fontSize={12}
              fontFamily='ui-sans-serif, system-ui, sans-serif'
            >
              {tick}
            </text>
          </g>
        ))}

        {y
          .ticks(4)
          .filter((tick) => tick > 0)
          .map((tick) => (
            <g key={`y-${tick}`}>
              <line
                x1={0}
                x2={innerWidth}
                y1={y(tick)}
                y2={y(tick)}
                stroke={readColor(gridColor, "#E5E7EB")}
                strokeWidth={1}
              />
              <text
                x={-8}
                y={y(tick) + 4}
                textAnchor='end'
                fill={readColor(axisColor, "#475569")}
                fontSize={12}
                fontFamily='ui-sans-serif, system-ui, sans-serif'
              >
                {tick}
              </text>
            </g>
          ))}
      </g>
    </svg>
  );
}

export default withChartTheme(HistogramDistribution);
