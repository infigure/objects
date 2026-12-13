"use client";

import React from "react";
import {
  PlotArea,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";
import { MiniLineChart, type MiniLinePoint } from "../Chart primitives/parts/sparkline";

type SparklineProps = {
  data?: unknown;
  width?: number;
  height?: number;
  color?: string;
  showDots?: boolean;
};

/** A bare trend line — no axes, no labels — that fills whatever holds it. */
function Sparkline({
  data,
  color,
  showDots = true,
}: SparklineProps) {
  const points = toRows(data)
    .map((row) => ({ x: toNumber(row.x), y: toNumber(row.y) }))
    .filter(
      (point): point is MiniLinePoint =>
        Number.isFinite(point.x) && Number.isFinite(point.y)
    )
    .sort((a, b) => a.x - b.x);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <PlotArea>
        {({ width, height }) => (
          <MiniLineChart
            points={points}
            width={width}
            height={height}
            color={color || undefined}
            showDots={showDots}
          />
        )}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(Sparkline);
