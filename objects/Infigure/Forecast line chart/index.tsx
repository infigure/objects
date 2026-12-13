"use client";

import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type ForecastRow = {
  period: string;
  actual: number;
  forecast: number;
  lower: number;
  upper: number;
};

type ForecastLineChartProps = {
  data?: unknown;
  width: number;
  height: number;
};

function ForecastLineChart({ data, width, height }: ForecastLineChartProps) {
  const INK = useInk();
  const rows = toRows(data)
    .map((row, index): ForecastRow => ({
      period: toText(row.period) || `Period ${index + 1}`,
      actual: toNumber(row.actual),
      forecast: toNumber(row.forecast),
      lower: toNumber(row.lower),
      upper: toNumber(row.upper),
    }))
    .filter((row) => [row.actual, row.forecast, row.lower, row.upper].some(Number.isFinite));
  const actualColor = INK.text;
  const forecastColor = INK.accent;
  const bandColor = INK.accent;
  const muted = INK.muted;
  const surface = INK.surface;
  const fontFamily = INK.font;
  const plotWidth = Math.max(360, Number(width) || 640);
  const plotHeight = Math.max(240, Number(height) || 420);
  const [active, setActive] = React.useState<number | null>(null);

  if (!rows.length)
    return (
      <div style={{ width: plotWidth, height: plotHeight, display: "grid", placeItems: "center", color: muted, fontFamily }}>
        Connect forecast rows to render this visual.
      </div>
    );

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", fontFamily }}>
      <PlotArea>
        {({ width: innerWidth, height: innerHeight }) => {
          const margin = { top: 34, right: 24, bottom: 46, left: 54 };
          const chartWidth = Math.max(1, innerWidth - margin.left - margin.right);
          const chartHeight = Math.max(1, innerHeight - margin.top - margin.bottom);
          const values = rows.flatMap((row) => [row.actual, row.forecast, row.lower, row.upper]);
          const extent = d3.extent(values) as [number, number];
          const y = d3.scaleLinear().domain([Math.min(0, extent[0] || 0), extent[1] || 1]).nice().range([chartHeight, 0]);
          const x = d3.scalePoint<string>().domain(rows.map((row) => row.period)).range([0, chartWidth]).padding(0.2);
          const line = (key: keyof Pick<ForecastRow, "actual" | "forecast">) =>
            d3.line<ForecastRow>().defined((row) => Number.isFinite(row[key])).x((row) => x(row.period) ?? 0).y((row) => y(row[key])).curve(d3.curveMonotoneX)(rows);
          const band = d3.area<ForecastRow>().defined((row) => Number.isFinite(row.lower) && Number.isFinite(row.upper)).x((row) => x(row.period) ?? 0).y0((row) => y(row.lower)).y1((row) => y(row.upper)).curve(d3.curveMonotoneX)(rows);
          const tickEvery = Math.max(1, Math.ceil(rows.length / 7));
          return (
            <svg width={innerWidth} height={innerHeight} role='img' aria-label='Forecast line chart' style={{ display: "block", overflow: "visible" }}>
              <g transform={`translate(${margin.left},${margin.top})`}>
                {y.ticks(5).map((tick) => (
                  <g key={tick}>
                    <line x2={chartWidth} y1={y(tick)} y2={y(tick)} stroke={muted} strokeOpacity={0.24} />
                    <text x={-10} y={y(tick) + 4} textAnchor='end' fill={muted} fontSize={11}>{d3.format(",.0~f")(tick)}</text>
                  </g>
                ))}
                {rows.map((row, index) => index % tickEvery === 0 ? <text key={row.period} x={x(row.period) ?? 0} y={chartHeight + 28} textAnchor='middle' fill={muted} fontSize={11}>{row.period}</text> : null)}
                {band ? <path d={band} fill={bandColor} fillOpacity={0.14} /> : null}
                <path d={line("actual") || undefined} fill='none' stroke={actualColor} strokeWidth={2.5} strokeLinecap='round' strokeLinejoin='round' />
                <path d={line("forecast") || undefined} fill='none' stroke={forecastColor} strokeWidth={2.5} strokeDasharray='7 5' strokeLinecap='round' strokeLinejoin='round' />
                {rows.map((row, index) => {
                  const xPosition = x(row.period) ?? 0;
                  const isActive = active === index;
                  return (
                    <g key={row.period} onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive(null)}>
                      {Number.isFinite(row.actual) ? <circle cx={xPosition} cy={y(row.actual)} r={isActive ? 5 : 3} fill={actualColor} stroke={surface} strokeWidth={1.5} /> : null}
                      {Number.isFinite(row.forecast) ? <circle cx={xPosition} cy={y(row.forecast)} r={isActive ? 5 : 3} fill={forecastColor} stroke={surface} strokeWidth={1.5} /> : null}
                      <rect x={xPosition - 14} y={0} width={28} height={chartHeight} fill='transparent' />
                    </g>
                  );
                })}
                <line x2={chartWidth} y1={chartHeight} y2={chartHeight} stroke={muted} strokeOpacity={0.32} />
                <g transform='translate(0,-20)'>
                  <circle cx={5} cy={0} r={4} fill={actualColor} />
                  <text x={14} y={4} fill={muted} fontSize={11}>Actual</text>
                  <line x1={76} x2={94} y1={0} y2={0} stroke={forecastColor} strokeWidth={2.5} strokeDasharray='5 4' />
                  <text x={102} y={4} fill={muted} fontSize={11}>Forecast</text>
                  {band ? <><rect x={184} y={-5} width={10} height={10} fill={bandColor} fillOpacity={0.3} /><text x={200} y={4} fill={muted} fontSize={11}>Confidence band</text></> : null}
                </g>
              </g>
            </svg>
          );
        }}
      </PlotArea>
      {active !== null ? (
        <Tooltip
          x={Math.min(plotWidth - 230, 170)}
          y={42}
          bounds={{ width: plotWidth, height: plotHeight }}
          title={rows[active].period}
          rows={[
            ...(Number.isFinite(rows[active].actual) ? [{ label: "Actual", value: d3.format(",.2~f")(rows[active].actual), color: actualColor }] : []),
            ...(Number.isFinite(rows[active].forecast) ? [{ label: "Forecast", value: d3.format(",.2~f")(rows[active].forecast), color: forecastColor }] : []),
            ...(Number.isFinite(rows[active].lower) && Number.isFinite(rows[active].upper) ? [{ label: "Range", value: `${d3.format(",.2~f")(rows[active].lower)}–${d3.format(",.2~f")(rows[active].upper)}`, color: bandColor }] : []),
          ]}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(ForecastLineChart);
