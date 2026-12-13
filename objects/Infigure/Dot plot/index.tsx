import React from "react";
import * as d3 from "d3";
import {
  Empty,
  Legend,
  PlotArea,
  Tooltip,
  formatNumber,
  measureText,
  readText,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { AxisBottom, Grid } from "../Chart primitives/parts/axes";

// Values as dots on a common scale, one row per label: lighter than bars when
// the zero point carries no meaning. A `secondary` value draws a second dot.

type DotPlotProps = ChartProps & {
  valueLabel?: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  sort?: "none" | "value";
  radius?: number;
  includeZero?: boolean;
};

type Entry = { label: string; value: number; secondary: number };

function DotPlot({
  data,
  width,
  height,
  valueLabel = "Value",
  secondaryLabel = "Comparison",
  primaryColor = "",
  secondaryColor = "",
  format = "number",
  sort = "value",
  radius = 5,
  includeZero = false,
}: DotPlotProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const entries = React.useMemo<Entry[]>(() => {
    const rows = toRows(data)
      .map((row, index) => ({ label: readText(row.label ?? row.category ?? row.name, `Item ${index + 1}`), value: toNumber(row.value), secondary: toNumber(row.secondary) }))
      .filter((row) => Number.isFinite(row.value));
    return sort === "value" ? rows.sort((a, b) => b.value - a.value) : rows;
  }, [data, sort]);
  if (entries.length === 0) return <Empty width={width} height={height} />;
  const first = primaryColor || ink.accent;
  const second = secondaryColor || ink.secondary;
  const paired = entries.some((entry) => Number.isFinite(entry.secondary));
  const values = entries.flatMap((entry) => [entry.value, ...(Number.isFinite(entry.secondary) ? [entry.secondary] : [])]);
  const extent = d3.extent(includeZero ? [0, ...values] : values) as [number, number];
  const labelWidth = Math.min(180, 12 + Math.max(...entries.map((entry) => measureText(entry.label, 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      {paired ? (
        <div style={{ marginBottom: 10 }}>
          <Legend items={[{ id: "value", label: valueLabel, color: first, mark: "dot" }, { id: "secondary", label: secondaryLabel, color: second, mark: "dot" }]} />
        </div>
      ) : null}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setActive(null)}>
          {({ width: w, height: h }) => {
            const margin = { top: 6, right: 16, bottom: 26, left: labelWidth };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const x = d3.scaleLinear().domain(extent).nice().range([0, innerWidth]);
            const y = d3.scaleBand().domain(entries.map((entry) => entry.label)).range([0, innerHeight]).padding(0.4);
            return (
              <>
                <svg width={w} height={h} role='img' aria-label='Dot plot' style={{ display: "block" }}>
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    <Grid scale={x} length={innerHeight} direction='vertical' />
                    {entries.map((entry, index) => {
                      const cy = (y(entry.label) ?? 0) + y.bandwidth() / 2;
                      const dim = active != null && active !== index;
                      return (
                        <g key={entry.label} opacity={dim ? 0.4 : 1} onPointerEnter={() => setActive(index)}>
                          <line x2={innerWidth} y1={cy} y2={cy} stroke={ink.grid} strokeDasharray='1 3' />
                          <text x={-10} y={cy} dy='0.32em' textAnchor='end' fontSize={12} fontWeight={500} fill={ink.text}>
                            {entry.label}
                          </text>
                          {Number.isFinite(entry.secondary) ? <circle cx={x(entry.secondary)} cy={cy} r={radius} fill={second} /> : null}
                          <circle cx={x(entry.value)} cy={cy} r={radius} fill={first} stroke={ink.surface} strokeWidth={1} />
                        </g>
                      );
                    })}
                    <AxisBottom scale={x} y={innerHeight} format={(value: number) => formatNumber(value, format, { tick: true })} />
                  </g>
                </svg>
                {active != null ? (
                  <Tooltip
                    x={margin.left + x(entries[active].value)}
                    y={margin.top + (y(entries[active].label) ?? 0)}
                    bounds={{ width: w, height: h }}
                    title={entries[active].label}
                    rows={[
                      { label: valueLabel, value: formatNumber(entries[active].value, format), color: first },
                      ...(Number.isFinite(entries[active].secondary) ? [{ label: secondaryLabel, value: formatNumber(entries[active].secondary, format), color: second }] : []),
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

export default withChartTheme(DotPlot);
