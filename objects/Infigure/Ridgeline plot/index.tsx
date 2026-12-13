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
import { groupValues, kde, samples, summarise } from "../Chart primitives/parts/stats";

// One density per group, stacked down the page and overlapping a little, so
// many distributions compare at a glance. Groups keep their bound order.

type RidgelineProps = ChartProps & {
  bandwidth?: number;
  /** How far each ridge rises into the one above: 1 is one row's height. */
  overlap?: number;
  color?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
};

function Ridgeline({ data, width, height, bandwidth = 0, overlap = 1.6, color = "", format = "number" }: RidgelineProps) {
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
  if (groups.length === 0) return <Empty width={width} height={height} />;
  const fill = color || ink.accent;
  const all = groups.flatMap((group) => group.values);
  const [low, high] = d3.extent(all) as [number, number];
  const pad = (high - low) * 0.06 || 1;
  const domain: [number, number] = [low - pad, high + pad];
  const xs = samples(domain, 80);
  const ridges = groups.map((group) => ({ ...group, density: kde(group.values, xs, bandwidth > 0 ? bandwidth : undefined), summary: summarise(group.values)! }));
  const peak = d3.max(ridges, (ridge) => d3.max(ridge.density, (point) => point[1])) ?? 1;
  const labelWidth = Math.min(160, 12 + Math.max(...groups.map((group) => measureText(group.group, 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setActive(null)}>
        {({ width: w, height: h }) => {
          const margin = { top: 24, right: 12, bottom: 28, left: labelWidth };
          const innerWidth = Math.max(1, w - margin.left - margin.right);
          const innerHeight = Math.max(1, h - margin.top - margin.bottom);
          const x = d3.scaleLinear().domain(domain).nice().range([0, innerWidth]);
          const row = d3.scaleBand().domain(ridges.map((ridge) => ridge.group)).range([0, innerHeight]).paddingInner(0);
          const rise = d3.scaleLinear().domain([0, peak]).range([0, row.bandwidth() * Math.max(0.2, overlap)]);
          const area = d3.area<[number, number]>().x((p) => x(p[0])).y0(0).y1((p) => -rise(p[1])).curve(d3.curveBasis);
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Ridgeline plot' style={{ display: "block", overflow: "visible" }}>
                <g transform={`translate(${margin.left},${margin.top})`}>
                  <Grid scale={x} length={innerHeight} direction='vertical' />
                  {ridges.map((ridge, index) => {
                    const base = (row(ridge.group) ?? 0) + row.bandwidth();
                    const dim = active != null && active !== index;
                    return (
                      <g key={ridge.group} transform={`translate(0,${base})`} onPointerEnter={() => setActive(index)}>
                        <path d={area(ridge.density) ?? undefined} fill={fill} fillOpacity={dim ? 0.18 : 0.5} stroke={ink.surface} strokeWidth={1.25} />
                        <path d={area(ridge.density) ?? undefined} fill='none' stroke={fill} strokeWidth={1.25} strokeOpacity={dim ? 0.4 : 1} />
                        <text x={-10} dy='-0.2em' textAnchor='end' fontSize={12} fontWeight={500} fill={dim ? ink.faint : ink.text}>
                          {ridge.group}
                        </text>
                      </g>
                    );
                  })}
                  <AxisBottom scale={x} y={innerHeight} format={(value: number) => formatNumber(value, format, { tick: true })} />
                </g>
              </svg>
              {active != null ? (
                <Tooltip
                  x={margin.left + x(ridges[active].summary.median)}
                  y={margin.top + (row(ridges[active].group) ?? 0)}
                  bounds={{ width: w, height: h }}
                  title={ridges[active].group}
                  rows={[
                    { label: "Median", value: formatNumber(ridges[active].summary.median, format), strong: true },
                    { label: "Middle half", value: `${formatNumber(ridges[active].summary.q1, format)}–${formatNumber(ridges[active].summary.q3, format)}` },
                    { label: "Count", value: formatNumber(ridges[active].values.length, "count") },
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

export default withChartTheme(Ridgeline);
