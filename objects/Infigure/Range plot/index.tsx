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

// The gap between two values for each label: a start dot, an end dot and the
// bar between them, coloured by whether the move was up or down.

type DumbbellProps = ChartProps & {
  startLabel?: string;
  endLabel?: string;
  startColor?: string;
  endColor?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  sort?: "none" | "change" | "end";
  radius?: number;
};

type Entry = { label: string; start: number; end: number };

function Dumbbell({
  data,
  width,
  height,
  startLabel = "Before",
  endLabel = "After",
  startColor = "",
  endColor = "",
  format = "number",
  sort = "change",
  radius = 5,
}: DumbbellProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const entries = React.useMemo<Entry[]>(() => {
    const rows = toRows(data)
      .map((row, index) => ({
        label: readText(row.label ?? row.category ?? row.name, `Item ${index + 1}`),
        start: toNumber(row.start ?? row.value),
        end: toNumber(row.end ?? row.secondary),
      }))
      .filter((row) => Number.isFinite(row.start) && Number.isFinite(row.end));
    if (sort === "change") rows.sort((a, b) => b.end - b.start - (a.end - a.start));
    if (sort === "end") rows.sort((a, b) => b.end - a.end);
    return rows;
  }, [data, sort]);
  if (entries.length === 0) return <Empty width={width} height={height} />;
  const from = startColor || ink.context;
  const to = endColor || ink.accent;
  const labelWidth = Math.min(180, 12 + Math.max(...entries.map((entry) => measureText(entry.label, 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      <div style={{ marginBottom: 10 }}>
        <Legend items={[{ id: "start", label: startLabel, color: from, mark: "dot" }, { id: "end", label: endLabel, color: to, mark: "dot" }]} />
      </div>
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setActive(null)}>
          {({ width: w, height: h }) => {
            const margin = { top: 6, right: 16, bottom: 26, left: labelWidth };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const x = d3
              .scaleLinear()
              .domain(d3.extent(entries.flatMap((entry) => [entry.start, entry.end])) as [number, number])
              .nice()
              .range([0, innerWidth]);
            const y = d3.scaleBand().domain(entries.map((entry) => entry.label)).range([0, innerHeight]).padding(0.4);
            return (
              <>
                <svg width={w} height={h} role='img' aria-label='Dumbbell plot' style={{ display: "block" }}>
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    <Grid scale={x} length={innerHeight} direction='vertical' />
                    {entries.map((entry, index) => {
                      const cy = (y(entry.label) ?? 0) + y.bandwidth() / 2;
                      const up = entry.end >= entry.start;
                      return (
                        <g key={entry.label} opacity={active != null && active !== index ? 0.4 : 1} onPointerEnter={() => setActive(index)}>
                          <text x={-10} y={cy} dy='0.32em' textAnchor='end' fontSize={12} fontWeight={500} fill={ink.text}>
                            {entry.label}
                          </text>
                          <line x1={x(entry.start)} x2={x(entry.end)} y1={cy} y2={cy} stroke={up ? ink.positive : ink.negative} strokeOpacity={0.55} strokeWidth={Math.max(2, radius * 0.8)} strokeLinecap='round' />
                          <circle cx={x(entry.start)} cy={cy} r={radius} fill={from} />
                          <circle cx={x(entry.end)} cy={cy} r={radius} fill={to} stroke={ink.surface} strokeWidth={1} />
                        </g>
                      );
                    })}
                    <AxisBottom scale={x} y={innerHeight} format={(value: number) => formatNumber(value, format, { tick: true })} />
                  </g>
                </svg>
                {active != null ? (
                  <Tooltip
                    x={margin.left + x(entries[active].end)}
                    y={margin.top + (y(entries[active].label) ?? 0)}
                    bounds={{ width: w, height: h }}
                    title={entries[active].label}
                    rows={[
                      { label: startLabel, value: formatNumber(entries[active].start, format), color: from },
                      { label: endLabel, value: formatNumber(entries[active].end, format), color: to },
                      { label: "Change", value: `${entries[active].end >= entries[active].start ? "+" : "−"}${formatNumber(Math.abs(entries[active].end - entries[active].start), format)}`, strong: true },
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

export default withChartTheme(Dumbbell);
