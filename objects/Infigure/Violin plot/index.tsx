import React from "react";
import * as d3 from "d3";
import {
  Empty,
  PlotArea,
  Tooltip,
  formatNumber,
  parseList,
  readText,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { AxisBottom, AxisLeft, Grid } from "../Chart primitives/parts/axes";
import { groupValues, kde, samples, summarise } from "../Chart primitives/parts/stats";

// Each group's distribution as a mirrored density, with its quartiles and
// median marked inside, so shape and summary read together.

type ViolinProps = ChartProps & {
  bandwidth?: number;
  colors?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  showQuartiles?: boolean;
};

function Violin({ data, width, height, bandwidth = 0, colors = "", format = "number", showQuartiles = true }: ViolinProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const groups = React.useMemo(
    () =>
      groupValues(
        toRows(data)
          .map((row) => ({ group: readText(row.group ?? row.label ?? row.category, "All"), value: toNumber(row.value) }))
          .filter((row) => Number.isFinite(row.value))
      ),
    [data]
  );
  const palette = parseList(colors);
  const color = (index: number) => palette[index] ?? ink.series[index % ink.series.length];
  if (groups.length === 0) return <Empty width={width} height={height} />;
  const all = groups.flatMap((group) => group.values);
  const [low, high] = d3.extent(all) as [number, number];
  const pad = (high - low) * 0.06 || 1;
  const domain: [number, number] = [low - pad, high + pad];
  const ys = samples(domain, 64);
  const shapes = groups.map((group) => ({
    ...group,
    density: kde(group.values, ys, bandwidth > 0 ? bandwidth : undefined),
    summary: summarise(group.values)!,
  }));
  const peak = d3.max(shapes, (shape) => d3.max(shape.density, (point) => point[1])) ?? 1;
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setActive(null)}>
        {({ width: w, height: h }) => {
          const margin = { top: 10, right: 12, bottom: 28, left: 44 };
          const innerWidth = Math.max(1, w - margin.left - margin.right);
          const innerHeight = Math.max(1, h - margin.top - margin.bottom);
          const x = d3.scaleBand().domain(shapes.map((shape) => shape.group)).range([0, innerWidth]).padding(0.12);
          const y = d3.scaleLinear().domain(domain).nice().range([innerHeight, 0]);
          const half = d3.scaleLinear().domain([0, peak]).range([0, x.bandwidth() / 2]);
          const area = d3
            .area<[number, number]>()
            .y((point) => y(point[0]))
            .x0((point) => -half(point[1]))
            .x1((point) => half(point[1]))
            .curve(d3.curveBasis);
          const tick = (value: number) => formatNumber(value, format, { tick: true });
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Violin plot' style={{ display: "block" }}>
                <g transform={`translate(${margin.left},${margin.top})`}>
                  <Grid scale={y} length={innerWidth} />
                  <AxisLeft scale={y} format={tick} />
                  {shapes.map((shape, index) => {
                    const cx = (x(shape.group) ?? 0) + x.bandwidth() / 2;
                    const { q1, median, q3 } = shape.summary;
                    return (
                      <g key={shape.group} transform={`translate(${cx},0)`} onPointerEnter={() => setActive(index)}>
                        <path d={area(shape.density) ?? undefined} fill={color(index)} fillOpacity={active == null || active === index ? 0.55 : 0.2} stroke={color(index)} strokeWidth={1} />
                        {showQuartiles ? (
                          <>
                            <rect x={-3} width={6} y={y(q3)} height={Math.max(1, y(q1) - y(q3))} rx={3} fill={ink.text} fillOpacity={0.75} />
                            <circle cy={y(median)} r={3.5} fill={ink.surface} stroke={ink.text} strokeWidth={1.25} />
                          </>
                        ) : null}
                      </g>
                    );
                  })}
                  <AxisBottom scale={x} y={innerHeight} />
                </g>
              </svg>
              {active != null ? (
                <Tooltip
                  x={margin.left + (x(shapes[active].group) ?? 0) + x.bandwidth() / 2}
                  y={margin.top + y(shapes[active].summary.median)}
                  bounds={{ width: w, height: h }}
                  title={shapes[active].group}
                  rows={[
                    { label: "Median", value: formatNumber(shapes[active].summary.median, format), strong: true },
                    { label: "Middle half", value: `${formatNumber(shapes[active].summary.q1, format)}–${formatNumber(shapes[active].summary.q3, format)}` },
                    { label: "Range", value: `${formatNumber(shapes[active].summary.min, format)}–${formatNumber(shapes[active].summary.max, format)}` },
                    { label: "Count", value: formatNumber(shapes[active].values.length, "count") },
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

export default withChartTheme(Violin);
