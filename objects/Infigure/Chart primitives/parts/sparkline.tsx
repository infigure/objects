import React from "react";
import * as d3 from "d3";
import { useInk } from "./theme";

export type MiniLinePoint = { x: number; y: number };

export type MiniLineChartProps = {
  points: MiniLinePoint[];
  width: number;
  height: number;
  color?: string;
  showDots?: boolean;
};

/** The small, dependency-free trend mark shared by tables and card Objects. */
export function MiniLineChart({
  points,
  width,
  height,
  color,
  showDots = true,
}: MiniLineChartProps) {
  const ink = useInk();
  const stroke = color || ink.accent;
  if (points.length < 2 || width <= 0 || height <= 0) return null;
  const x = d3
    .scaleLinear()
    .domain(d3.extent(points, (point) => point.x) as [number, number])
    .range([3, Math.max(3, width - 3)]);
  const y = d3
    .scaleLinear()
    .domain(d3.extent(points, (point) => point.y) as [number, number])
    .nice()
    .range([Math.max(3, height - 4), 4]);
  const line = d3
    .line<MiniLinePoint>()
    .x((point) => x(point.x))
    .y((point) => y(point.y))
    .curve(d3.curveMonotoneX);
  return (
    <svg
      width={width}
      height={height}
      style={{ display: "block", overflow: "visible" }}
      aria-label='Mini line chart'
    >
      <line
        x1={0}
        x2={width}
        y1={height - 1}
        y2={height - 1}
        stroke={ink.grid}
      />
      <path
        d={line(points) ?? ""}
        fill='none'
        stroke={stroke}
        strokeWidth={1.7}
        strokeLinecap='round'
      />
      {showDots ? (
        <>
          <circle
            cx={x(points[0].x)}
            cy={y(points[0].y)}
            r={2.5}
            fill={stroke}
          />
          <circle
            cx={x(points[points.length - 1].x)}
            cy={y(points[points.length - 1].y)}
            r={2.5}
            fill={stroke}
          />
        </>
      ) : null}
    </svg>
  );
}
