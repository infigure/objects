"use client";

import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type WarmingStripesProps = {
  data?: unknown;
  width: number;
  height: number;
  unit?: string;
  referenceStart?: number;
  referenceEnd?: number;
  view?: "stripes" | "bars";
};

type TemperatureRow = { year: number; value: number };

const RED_BLUE = (value: number) => d3.interpolateRdBu(1 - value);

function WarmingStripes({
  data,
  width,
  height,
  unit = "°C",
  referenceStart = 1971,
  referenceEnd = 2000,
  view: initialView = "stripes",
}: WarmingStripesProps) {
  const INK = useInk();
  const [view, setView] = React.useState<"stripes" | "bars">(initialView === "bars" ? "bars" : "stripes");
  const [hover, setHover] = React.useState<number | null>(null);
  React.useEffect(() => setView(initialView === "bars" ? "bars" : "stripes"), [initialView]);
  const rows = toRows(data)
    .map((row) => ({ year: toNumber(row.year), value: toNumber(row.value ?? row.anomaly) }))
    .filter((row): row is TemperatureRow => Number.isFinite(row.year) && Number.isFinite(row.value))
    .sort((a, b) => a.year - b.year);
  const foreground = INK.text;
  const muted = INK.muted;
  const fontFamily = INK.font;

  return (
    <div style={{ position: "relative", width: width || "100%", height: height || "100%", fontFamily }}>
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: plotWidth, height: plotHeight }) => {
          if (!rows.length) return <div style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", color: muted }}>Connect year and anomaly rows to render this visual.</div>;
          const reference = rows.filter((row) => row.year >= referenceStart && row.year <= referenceEnd);
          const centre = d3.mean(reference.length ? reference : rows, (row) => row.value) ?? 0;
          const spread = d3.max(rows, (row) => Math.abs(row.value - centre)) || 1;
          const color = d3.scaleDiverging<string>(RED_BLUE).domain([centre - spread, centre, centre + spread]).clamp(true);
          const margin = { top: view === "bars" ? 8 : 0, right: 0, bottom: 54, left: view === "bars" ? 42 : 0 };
          const innerWidth = Math.max(1, plotWidth - margin.left - margin.right);
          const innerHeight = Math.max(1, plotHeight - margin.top - margin.bottom);
          const x = d3.scaleBand<number>().domain(rows.map((row) => row.year)).range([0, innerWidth]).paddingInner(view === "bars" ? 0.18 : 0);
          const yDomain = d3.extent(rows, (row) => row.value) as [number, number];
          const y = d3.scaleLinear().domain([Math.min(0, yDomain[0]), Math.max(0, yDomain[1])]).nice().range([innerHeight, 0]);
          const first = rows[0].year;
          const last = rows[rows.length - 1].year;
          const step = innerWidth < 360 ? 40 : 20;
          const ticks = d3.range(Math.ceil(first / step) * step, last + 1, step);
          const active = hover === null ? null : rows[hover];
          const locate = (event: React.PointerEvent<SVGRectElement>) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            const position = ((event.clientX - bounds.left) / (bounds.width || 1)) * innerWidth;
            setHover(Math.max(0, Math.min(rows.length - 1, Math.floor((position / innerWidth) * rows.length))));
          };
          const signed = d3.format("+.2f");
          return (
            <>
              <svg width={plotWidth} height={plotHeight} style={{ display: "block", overflow: "visible" }} role='img' aria-label='Warming stripes'>
                <g transform={`translate(${margin.left},${margin.top})`}>
                  {view === "bars" ? y.ticks(5).map((tick) => <g key={tick} transform={`translate(0,${y(tick)})`}><line x2={innerWidth} stroke={tick === 0 ? foreground : muted} strokeOpacity={tick === 0 ? 0.5 : 0.2} /><text x={-8} dy='0.32em' textAnchor='end' fontSize={11} fill={muted}>{signed(tick)}{unit}</text></g>) : null}
                  {rows.map((row, index) => {
                    const bandX = x(row.year) ?? 0;
                    if (view === "bars") {
                      const top = Math.min(y(row.value), y(0));
                      return <rect key={row.year} x={bandX} y={top} width={Math.max(0.5, x.bandwidth())} height={Math.max(0.5, Math.abs(y(row.value) - y(0)))} fill={color(row.value)} opacity={hover === null || hover === index ? 1 : 0.55} />;
                    }
                    return <rect key={row.year} x={bandX} y={0} width={x.bandwidth() + 0.6} height={innerHeight} fill={color(row.value)} shapeRendering='crispEdges' />;
                  })}
                  {active && view === "stripes" ? <rect x={(x(active.year) ?? 0) - 0.5} y={-0.5} width={x.bandwidth() + 1} height={innerHeight + 1} fill='none' stroke={foreground} pointerEvents='none' /> : null}
                  <g transform={`translate(0,${innerHeight})`}>
                    {ticks.map((tick) => <g key={tick} transform={`translate(${(x(tick) ?? 0) + x.bandwidth() / 2},0)`}><line y2={5} stroke={muted} strokeOpacity={0.6} /><text y={18} textAnchor='middle' fontSize={11} fill={muted}>{tick}</text></g>)}
                  </g>
                  <rect x={0} y={0} width={innerWidth} height={innerHeight} fill='transparent' onPointerMove={locate} onPointerDown={locate} />
                </g>
                <ColourKey width={Math.min(260, innerWidth)} low={centre - spread} high={centre + spread} color={color} unit={unit} label={`${referenceStart}–${referenceEnd} average`} x={margin.left} y={plotHeight - 6} />
              </svg>
              {active ? <Tooltip x={margin.left + (x(active.year) ?? 0) + x.bandwidth() / 2} y={margin.top + (view === "bars" ? y(active.value) : innerHeight / 2)} bounds={{ width: plotWidth, height: plotHeight }} title={String(active.year)} rows={[{ label: "Anomaly", value: `${signed(active.value)}${unit}`, color: color(active.value), mark: "square" }]} /> : null}
            </>
          );
        }}
      </PlotArea>
    </div>
  );
}

function ColourKey({ width, low, high, color, unit, label, x, y }: { width: number; low: number; high: number; color: d3.ScaleDiverging<string>; unit: string; label: string; x: number; y: number }) {
  const INK = useInk();
  const id = React.useId().replace(/:/g, "");
  const muted = INK.muted;
  const stops = d3.range(0, 1.0001, 0.1);
  const signed = d3.format("+.1f");
  return <g transform={`translate(${x},${y})`}>
    <defs><linearGradient id={`warming-key-${id}`} x1='0' x2='1' y1='0' y2='0'>{stops.map((step) => <stop key={step} offset={`${step * 100}%`} stopColor={color(low + step * (high - low))} />)}</linearGradient></defs>
    <text x={0} y={-12} fontSize={11} fill={muted}>{signed(low)}{unit}</text>
    <text x={width / 2} y={-12} textAnchor='middle' fontSize={11} fill={muted}>{label}</text>
    <text x={width} y={-12} textAnchor='end' fontSize={11} fill={muted}>{signed(high)}{unit}</text>
    <rect x={0} y={-6} width={width} height={6} rx={1} fill={`url(#warming-key-${id})`} />
  </g>;
}

export default withChartTheme(WarmingStripes);
