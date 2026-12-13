import React from "react";
import * as d3 from "d3";
import {
  Empty,
  Legend,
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
import { AxisBottom, Grid } from "../Chart primitives/parts/axes";
import { groupValues, kde, samples } from "../Chart primitives/parts/stats";

// The shape of a distribution as a smooth curve, one per group, overlaid on
// one axis. Hover to read each group's density at that value.

type DensityProps = ChartProps & {
  /** The smoothing width, in the value's units; 0 picks one from the data. */
  bandwidth?: number;
  colors?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  fill?: boolean;
  showLegend?: boolean;
};

function Density({ data, width, height, bandwidth = 0, colors = "", format = "number", fill = true, showLegend = true }: DensityProps) {
  const ink = useInk();
  const [at, setAt] = React.useState<number | null>(null);
  const groups = React.useMemo(
    () =>
      groupValues(
        toRows(data)
          .map((row) => ({ group: readText(row.group ?? row.label ?? row.series, "All"), value: toNumber(row.value) }))
          .filter((row) => Number.isFinite(row.value))
      ),
    [data]
  );
  const palette = parseList(colors);
  const color = (index: number) => palette[index] ?? ink.series[index % ink.series.length];
  if (groups.length === 0) return <Empty width={width} height={height} />;
  const all = groups.flatMap((group) => group.values);
  const [low, high] = d3.extent(all) as [number, number];
  const pad = (high - low) * 0.08 || 1;
  const domain: [number, number] = [low - pad, high + pad];
  const xs = samples(domain, 96);
  const curves = groups.map((group) => ({ ...group, points: kde(group.values, xs, bandwidth > 0 ? bandwidth : undefined) }));
  const yMax = d3.max(curves, (curve) => d3.max(curve.points, (point) => point[1])) ?? 1;
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      {showLegend && groups.length > 1 ? (
        <div style={{ marginBottom: 12 }}>
          <Legend items={groups.map((group, index) => ({ id: group.group, label: group.group, color: color(index), mark: "line" }))} />
        </div>
      ) : null}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setAt(null)}>
          {({ width: w, height: h }) => {
            const margin = { top: 8, right: 12, bottom: 28, left: 12 };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const x = d3.scaleLinear().domain(domain).nice().range([0, innerWidth]);
            const y = d3.scaleLinear().domain([0, yMax]).range([innerHeight, 0]);
            const area = d3.area<[number, number]>().x((p) => x(p[0])).y0(innerHeight).y1((p) => y(p[1])).curve(d3.curveBasis);
            const line = d3.line<[number, number]>().x((p) => x(p[0])).y((p) => y(p[1])).curve(d3.curveBasis);
            const index = at == null ? -1 : d3.bisector((value: number) => value).center(xs, at);
            return (
              <>
                <svg
                  width={w}
                  height={h}
                  role='img'
                  aria-label='Density plot'
                  style={{ display: "block" }}
                  onPointerMove={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    setAt(x.invert(event.clientX - box.left - margin.left));
                  }}
                >
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    <Grid scale={x} length={innerHeight} direction='vertical' />
                    {curves.map((curve, i) => (
                      <g key={curve.group}>
                        {fill ? <path d={area(curve.points) ?? undefined} fill={color(i)} fillOpacity={0.16} /> : null}
                        <path d={line(curve.points) ?? undefined} fill='none' stroke={color(i)} strokeWidth={1.75} />
                      </g>
                    ))}
                    <line x2={innerWidth} y1={innerHeight} y2={innerHeight} stroke={ink.rule} />
                    {curves.flatMap((curve, i) =>
                      curve.values.map((value, j) => (
                        <line key={`${curve.group}-${j}`} x1={x(value)} x2={x(value)} y1={innerHeight} y2={innerHeight + 4} stroke={color(i)} strokeOpacity={0.5} />
                      ))
                    )}
                    <AxisBottom scale={x} y={innerHeight + 4} format={(value: number) => formatNumber(value, format, { tick: true })} />
                    {index >= 0 ? <line x1={x(xs[index])} x2={x(xs[index])} y1={0} y2={innerHeight} stroke={ink.rule} /> : null}
                  </g>
                </svg>
                {index >= 0 ? (
                  <Tooltip
                    x={margin.left + x(xs[index])}
                    y={margin.top + innerHeight / 3}
                    bounds={{ width: w, height: h }}
                    title={formatNumber(xs[index], format)}
                    rows={curves.map((curve, i) => ({
                      label: curve.group,
                      value: formatNumber(curve.points[index][1] / (d3.max(curve.points, (p) => p[1]) || 1), "percent") + " of peak",
                      color: color(i),
                      mark: "line" as const,
                    }))}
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

export default withChartTheme(Density);
