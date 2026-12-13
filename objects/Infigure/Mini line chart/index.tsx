"use client";

import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type MiniLineChartProps = {
  data?: unknown;
  width: number;
  height: number;
  color?: string;
  showDots?: boolean;
};

type Point = { x: number; y: number };

function MiniLineChart({
  data,
  width,
  height,
  color,
  showDots = true,
}: MiniLineChartProps) {
  const INK = useInk();
  const points = toRows(data)
    .map((row) => ({ x: toNumber(row.x), y: toNumber(row.y) }))
    .filter((point): point is Point => Number.isFinite(point.x) && Number.isFinite(point.y))
    .sort((a, b) => a.x - b.x);
  const lineColor = color || INK.accent;
  const muted = INK.muted;
  const surface = INK.surface;
  const w = Math.max(160, Number(width) || 320);
  const h = Math.max(80, Number(height) || 180);

  if (points.length < 2)
    return (
      <div
        style={{
          width: w,
          height: h,
          display: "grid",
          placeItems: "center",
          color: muted,
          fontFamily: INK.font,
          fontSize: 12,
        }}
      >
        Connect two or more points to render this visual.
      </div>
    );

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <PlotArea>
        {({ width: plotWidth, height: plotHeight }) => {
          const margin = { top: 12, right: 12, bottom: 18, left: 28 };
          const innerWidth = Math.max(1, plotWidth - margin.left - margin.right);
          const innerHeight = Math.max(1, plotHeight - margin.top - margin.bottom);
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
          const line = d3
            .line<Point>()
            .x((point) => x(point.x))
            .y((point) => y(point.y))
            .curve(d3.curveMonotoneX)(points);
          const area = d3
            .area<Point>()
            .x((point) => x(point.x))
            .y0(innerHeight)
            .y1((point) => y(point.y))
            .curve(d3.curveMonotoneX)(points);
          const first = points[0];
          const last = points[points.length - 1];
          return (
            <svg
              width={plotWidth}
              height={plotHeight}
              role='img'
              aria-label='Mini line chart'
              style={{ display: "block", overflow: "visible" }}
            >
              <g transform={`translate(${margin.left},${margin.top})`}>
                {y.ticks(3).map((tick) => (
                  <g key={tick}>
                    <line
                      x2={innerWidth}
                      y1={y(tick)}
                      y2={y(tick)}
                      stroke={muted}
                      strokeOpacity={0.24}
                    />
                    <text
                      x={-8}
                      y={y(tick) + 4}
                      textAnchor='end'
                      fill={muted}
                      fontSize={10}
                    >
                      {d3.format(",.2~s")(tick)}
                    </text>
                  </g>
                ))}
                <path d={area || undefined} fill={lineColor} fillOpacity={0.1} />
                <path
                  d={line || undefined}
                  fill='none'
                  stroke={lineColor}
                  strokeWidth={2.5}
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                {showDots ? (
                  <>
                    <circle cx={x(first.x)} cy={y(first.y)} r={3} fill={surface} stroke={lineColor} strokeWidth={2} />
                    <circle cx={x(last.x)} cy={y(last.y)} r={4} fill={surface} stroke={lineColor} strokeWidth={2} />
                  </>
                ) : null}
                <line x2={innerWidth} y1={innerHeight} y2={innerHeight} stroke={muted} strokeOpacity={0.24} />
              </g>
            </svg>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(MiniLineChart);
