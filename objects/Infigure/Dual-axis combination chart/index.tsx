import React from "react";
import * as d3 from "d3";
import {
  Empty,
  Legend,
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
import { AxisBottom, AxisLeft, Grid } from "../Chart primitives/parts/axes";

// Columns and a line over the same categories, each on its own axis: an
// amount on the left, a rate on the right.

type DualAxisProps = ChartProps & {
  barLabel?: string;
  lineLabel?: string;
  barColor?: string;
  lineColor?: string;
  barFormat?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  lineFormat?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  barRadius?: number;
};

type Entry = { category: string; bar: number; line: number };

function DualAxis({
  data,
  width,
  height,
  barLabel = "Amount",
  lineLabel = "Rate",
  barColor = "",
  lineColor = "",
  barFormat = "compact",
  lineFormat = "number",
  barRadius = 3,
}: DualAxisProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const entries = React.useMemo<Entry[]>(
    () =>
      toRows(data)
        .map((row, index) => ({
          category: readText(row.category ?? row.label ?? row.x, `Item ${index + 1}`),
          bar: toNumber(row.value),
          line: toNumber(row.secondary ?? row.line),
        }))
        .filter((entry) => Number.isFinite(entry.bar) || Number.isFinite(entry.line)),
    [data]
  );
  if (entries.length === 0) return <Empty width={width} height={height} />;
  const bars = barColor || ink.accent;
  const line = lineColor || ink.text;
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      <div style={{ marginBottom: 10 }}>
        <Legend items={[{ id: "bar", label: barLabel, color: bars }, { id: "line", label: lineLabel, color: line, mark: "line" }]} />
      </div>
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setActive(null)}>
          {({ width: w, height: h }) => {
            const margin = { top: 10, right: 48, bottom: 26, left: 48 };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const x = d3.scaleBand().domain(entries.map((entry) => entry.category)).range([0, innerWidth]).padding(0.28);
            const yBar = d3.scaleLinear().domain([0, d3.max(entries, (entry) => entry.bar) ?? 1]).nice(5).range([innerHeight, 0]);
            const lineValues = entries.map((entry) => entry.line).filter(Number.isFinite);
            const [lineLow = 0, lineHigh = 1] = d3.extent(lineValues);
            const yLine = d3.scaleLinear().domain([Math.min(0, lineLow), lineHigh]).nice(5).range([innerHeight, 0]);
            const path = d3
              .line<Entry>()
              .defined((entry) => Number.isFinite(entry.line))
              .x((entry) => (x(entry.category) ?? 0) + x.bandwidth() / 2)
              .y((entry) => yLine(entry.line))
              .curve(d3.curveMonotoneX)(entries);
            const step = Math.max(1, Math.ceil(entries.length / Math.max(1, innerWidth / 64)));
            return (
              <>
                <svg width={w} height={h} role='img' aria-label={`${barLabel} and ${lineLabel}`} style={{ display: "block" }}>
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    <Grid scale={yBar} length={innerWidth} />
                    <AxisLeft scale={yBar} format={(value: number) => formatNumber(value, barFormat, { tick: true })} />
                    <AxisLeft scale={yLine} x={innerWidth} side='right' format={(value: number) => formatNumber(value, lineFormat, { tick: true })} />
                    {entries.map((entry, index) =>
                      Number.isFinite(entry.bar) ? (
                        <rect
                          key={entry.category}
                          x={x(entry.category)}
                          y={yBar(entry.bar)}
                          width={x.bandwidth()}
                          height={Math.max(0, innerHeight - yBar(entry.bar))}
                          rx={Math.min(barRadius, x.bandwidth() / 2)}
                          fill={bars}
                          opacity={active == null || active === index ? 0.9 : 0.45}
                          onPointerEnter={() => setActive(index)}
                        />
                      ) : null
                    )}
                    <path d={path ?? undefined} fill='none' stroke={line} strokeWidth={2} pointerEvents='none' />
                    {entries.map((entry, index) =>
                      Number.isFinite(entry.line) ? (
                        <circle key={`dot-${entry.category}`} cx={(x(entry.category) ?? 0) + x.bandwidth() / 2} cy={yLine(entry.line)} r={active === index ? 4.5 : 3} fill={line} stroke={ink.surface} strokeWidth={1.5} pointerEvents='none' />
                      ) : null
                    )}
                    <AxisBottom scale={x} y={innerHeight} values={entries.filter((_, index) => index % step === 0).map((entry) => entry.category)} />
                  </g>
                </svg>
                {active != null ? (
                  <Tooltip
                    x={margin.left + (x(entries[active].category) ?? 0) + x.bandwidth() / 2}
                    y={margin.top + yBar(Number.isFinite(entries[active].bar) ? entries[active].bar : 0)}
                    bounds={{ width: w, height: h }}
                    title={entries[active].category}
                    rows={[
                      { label: barLabel, value: formatNumber(entries[active].bar, barFormat), color: bars, mark: "square" },
                      { label: lineLabel, value: formatNumber(entries[active].line, lineFormat), color: line, mark: "line" },
                    ]}
                  />
                ) : null}
              </>
            );
          }}
        </PlotArea>
      </div>
    </div>
  );
}

export default withChartTheme(DualAxis);
