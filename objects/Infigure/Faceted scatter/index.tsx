import React from "react";
import * as d3 from "d3";
import {
  Empty,
  PlotArea,
  Tooltip,
  formatNumber,
  readText,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { leastSquares } from "../Chart primitives/parts/basic";

// The same scatter split into one panel per facet, on shared scales, with
// every other facet's points left faintly behind for context and an optional
// fit in each panel.

type FacetedScatterProps = ChartProps & {
  xLabel?: string;
  yLabel?: string;
  color?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  xFormat?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  minPanelWidth?: number;
  showContext?: boolean;
  showTrendline?: boolean;
  pointRadius?: number;
};

type Point = { facet: string; label: string; x: number; y: number };

function FacetedScatter({
  data,
  width,
  height,
  xLabel = "x",
  yLabel = "y",
  color = "",
  format = "number",
  xFormat = "number",
  minPanelWidth = 200,
  showContext = true,
  showTrendline = true,
  pointRadius = 3.5,
}: FacetedScatterProps) {
  const ink = useInk();
  const [hover, setHover] = React.useState<{ point: Point; x: number; y: number } | null>(null);
  const points = React.useMemo<Point[]>(
    () =>
      toRows(data)
        .map((row, index) => ({
          facet: readText(row.facet ?? row.group, "All"),
          label: readText(row.label ?? row.name, `Point ${index + 1}`),
          x: toNumber(row.x),
          y: toNumber(row.y),
        }))
        .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y)),
    [data]
  );
  if (points.length === 0) return <Empty width={width} height={height} />;
  const fill = color || ink.accent;
  const facets = Array.from(d3.group(points, (point) => point.facet));
  const xDomain = d3.extent(points, (point) => point.x) as [number, number];
  const yDomain = d3.extent(points, (point) => point.y) as [number, number];
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const columns = Math.max(1, Math.min(facets.length, Math.floor(w / Math.max(120, minPanelWidth))));
          const rows = Math.ceil(facets.length / columns);
          const cellWidth = w / columns;
          const cellHeight = h / rows;
          const inner = { left: 36, right: 10, top: 22, bottom: 24 };
          const panelWidth = Math.max(1, cellWidth - inner.left - inner.right);
          const panelHeight = Math.max(1, cellHeight - inner.top - inner.bottom);
          const x = d3.scaleLinear().domain(xDomain).nice(4).range([0, panelWidth]);
          const y = d3.scaleLinear().domain(yDomain).nice(4).range([panelHeight, 0]);
          return (
            <>
              <svg width={w} height={h} role='img' aria-label={`${yLabel} against ${xLabel}, by facet`} style={{ display: "block" }}>
                {facets.map(([facet, members], index) => {
                  const left = (index % columns) * cellWidth + inner.left;
                  const top = Math.floor(index / columns) * cellHeight + inner.top;
                  const fit = showTrendline ? leastSquares(members.map((point) => [point.x, point.y])) : null;
                  return (
                    <g key={facet} transform={`translate(${left},${top})`}>
                      <text y={-8} fontSize={12.5} fontWeight={600} fill={ink.text}>
                        {facet}
                      </text>
                      <rect width={panelWidth} height={panelHeight} fill='none' stroke={ink.grid} />
                      {y.ticks(4).map((tick) => (
                        <text key={`y-${tick}`} x={-6} y={y(tick)} dy='0.32em' textAnchor='end' fontSize={10.5} fill={ink.muted}>
                          {formatNumber(tick, format, { tick: true })}
                        </text>
                      ))}
                      {x.ticks(4).map((tick) => (
                        <text key={`x-${tick}`} x={x(tick)} y={panelHeight + 14} textAnchor='middle' fontSize={10.5} fill={ink.muted}>
                          {formatNumber(tick, xFormat, { tick: true })}
                        </text>
                      ))}
                      {showContext
                        ? points
                            .filter((point) => point.facet !== facet)
                            .map((point, i) => <circle key={`context-${i}`} cx={x(point.x)} cy={y(point.y)} r={pointRadius * 0.7} fill={ink.context} fillOpacity={0.35} />)
                        : null}
                      {fit ? <line x1={x(fit[0][0])} y1={y(fit[0][1])} x2={x(fit[1][0])} y2={y(fit[1][1])} stroke={ink.text} strokeDasharray='4 3' strokeOpacity={0.6} /> : null}
                      {members.map((point, i) => (
                        <circle
                          key={`${point.label}-${i}`}
                          cx={x(point.x)}
                          cy={y(point.y)}
                          r={hover?.point === point ? pointRadius + 1.5 : pointRadius}
                          fill={fill}
                          stroke={ink.surface}
                          strokeWidth={0.75}
                          onPointerEnter={() => setHover({ point, x: left + x(point.x), y: top + y(point.y) })}
                        />
                      ))}
                    </g>
                  );
                })}
              </svg>
              {hover ? (
                <Tooltip
                  x={hover.x}
                  y={hover.y}
                  bounds={{ width: w, height: h }}
                  title={hover.point.label}
                  rows={[
                    { label: xLabel, value: formatNumber(hover.point.x, xFormat) },
                    { label: yLabel, value: formatNumber(hover.point.y, format) },
                  ]}
                  footer={hover.point.facet}
                />
              ) : null}
            </>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(FacetedScatter);
