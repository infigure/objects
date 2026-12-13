import React from "react";
import * as d3 from "d3";
import {
  Empty,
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
import { groupValues, summarise, type Summary } from "../Chart primitives/parts/stats";

// Each group's spread as nested bands: the 10th to 90th percentile, the
// middle half inside it, and the median as a mark. Bind raw values, or rows
// that already carry `p10`, `q1`, `median`, `q3` and `p90`.

type PercentileRangeProps = ChartProps & {
  color?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  sort?: "none" | "median";
  barHeight?: number;
};

type Band = { group: string; summary: Summary; count: number };

function PercentileRange({ data, width, height, color = "", format = "number", sort = "none", barHeight = 14 }: PercentileRangeProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const bands = React.useMemo<Band[]>(() => {
    const rows = toRows(data);
    const precomputed = rows.length > 0 && rows.every((row) => Number.isFinite(toNumber(row.median)));
    const out: Band[] = precomputed
      ? rows.map((row) => {
          const median = toNumber(row.median);
          const read = (key: string) => (Number.isFinite(toNumber(row[key])) ? toNumber(row[key]) : median);
          const summary: Summary = { min: read("min"), p10: read("p10"), q1: read("q1"), median, q3: read("q3"), p90: read("p90"), max: read("max"), mean: read("mean") };
          return { group: readText(row.group ?? row.label, "—"), summary, count: toNumber(row.count) };
        })
      : groupValues(
          rows
            .map((row) => ({ group: readText(row.group ?? row.label ?? row.category, "All"), value: toNumber(row.value) }))
            .filter((row) => Number.isFinite(row.value))
        ).map((group) => ({ group: group.group, summary: summarise(group.values)!, count: group.values.length }));
    return sort === "median" ? out.sort((a, b) => b.summary.median - a.summary.median) : out;
  }, [data, sort]);
  if (bands.length === 0) return <Empty width={width} height={height} />;
  const fill = color || ink.accent;
  const labelWidth = Math.min(180, 12 + Math.max(...bands.map((band) => measureText(band.group, 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setActive(null)}>
        {({ width: w, height: h }) => {
          const margin = { top: 8, right: 16, bottom: 28, left: labelWidth };
          const innerWidth = Math.max(1, w - margin.left - margin.right);
          const innerHeight = Math.max(1, h - margin.top - margin.bottom);
          const x = d3
            .scaleLinear()
            .domain([d3.min(bands, (band) => band.summary.p10) ?? 0, d3.max(bands, (band) => band.summary.p90) ?? 1])
            .nice()
            .range([0, innerWidth]);
          const y = d3.scaleBand().domain(bands.map((band) => band.group)).range([0, innerHeight]).padding(0.3);
          const thick = Math.min(Math.max(4, barHeight), y.bandwidth());
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Percentile range' style={{ display: "block" }}>
                <g transform={`translate(${margin.left},${margin.top})`}>
                  <Grid scale={x} length={innerHeight} direction='vertical' />
                  {bands.map((band, index) => {
                    const cy = (y(band.group) ?? 0) + y.bandwidth() / 2;
                    const { p10, q1, median, q3, p90 } = band.summary;
                    const dim = active != null && active !== index;
                    return (
                      <g key={band.group} opacity={dim ? 0.4 : 1} onPointerEnter={() => setActive(index)}>
                        <text x={-10} y={cy} dy='0.32em' textAnchor='end' fontSize={12} fontWeight={500} fill={ink.text}>
                          {band.group}
                        </text>
                        <rect x={x(p10)} y={cy - thick / 2} width={Math.max(1, x(p90) - x(p10))} height={thick} rx={thick / 2} fill={fill} fillOpacity={0.25} />
                        <rect x={x(q1)} y={cy - thick / 2} width={Math.max(1, x(q3) - x(q1))} height={thick} rx={thick / 2} fill={fill} fillOpacity={0.7} />
                        <line x1={x(median)} x2={x(median)} y1={cy - thick / 2 - 3} y2={cy + thick / 2 + 3} stroke={ink.text} strokeWidth={2} />
                      </g>
                    );
                  })}
                  <AxisBottom scale={x} y={innerHeight} format={(value: number) => formatNumber(value, format, { tick: true })} />
                </g>
              </svg>
              {active != null ? (
                <Tooltip
                  x={margin.left + x(bands[active].summary.median)}
                  y={margin.top + (y(bands[active].group) ?? 0)}
                  bounds={{ width: w, height: h }}
                  title={bands[active].group}
                  rows={[
                    { label: "Median", value: formatNumber(bands[active].summary.median, format), strong: true },
                    { label: "25th–75th", value: `${formatNumber(bands[active].summary.q1, format)}–${formatNumber(bands[active].summary.q3, format)}`, color: fill, mark: "square" },
                    { label: "10th–90th", value: `${formatNumber(bands[active].summary.p10, format)}–${formatNumber(bands[active].summary.p90, format)}` },
                  ]}
                />
              ) : null}
            </>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(PercentileRange);
