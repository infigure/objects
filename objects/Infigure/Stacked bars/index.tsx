import React from "react";
import * as d3 from "d3";
import {
  Empty,
  Legend,
  PlotArea,
  Tooltip,
  formatNumber,
  measureText,
  parseList,
  readText,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { AxisBottom, Grid } from "../Chart primitives/parts/axes";

// Horizontal bars built from their parts, in amounts: each group's total is
// its length, each part a segment in the same order and colour in every bar.

type StackedBarsProps = ChartProps & {
  colors?: string;
  order?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  sort?: "none" | "total";
  barRadius?: number;
  showTotals?: boolean;
};

type Part = { group: string; part: string; value: number };

function StackedBars({ data, width, height, colors = "", order = "", format = "number", sort = "total", barRadius = 2, showTotals = true }: StackedBarsProps) {
  const ink = useInk();
  const [hover, setHover] = React.useState<{ part: Part; x: number; y: number } | null>(null);
  const parts = React.useMemo<Part[]>(
    () =>
      toRows(data)
        .map((row) => ({
          group: readText(row.group ?? row.label ?? row.category, "—"),
          part: readText(row.part ?? row.series ?? row.segment, "Value"),
          value: toNumber(row.value),
        }))
        .filter((row) => Number.isFinite(row.value) && row.value >= 0),
    [data]
  );
  if (parts.length === 0) return <Empty width={width} height={height} />;
  const seen = Array.from(new Set(parts.map((part) => part.part)));
  const preferred = parseList(order).filter((name) => seen.includes(name));
  const keys = [...preferred, ...seen.filter((name) => !preferred.includes(name))];
  const palette = parseList(colors);
  const color = (key: string) => {
    const index = keys.indexOf(key);
    return palette[index] ?? ink.series[index % ink.series.length];
  };
  const byGroup = d3.rollup(parts, (members) => Object.fromEntries(members.map((member) => [member.part, member.value])), (part) => part.group);
  let table = Array.from(byGroup, ([group, values]) => ({ group, ...Object.fromEntries(keys.map((key) => [key, (values as Record<string, number>)[key] ?? 0])) })) as Array<Record<string, number | string>>;
  const totalOf = (row: Record<string, number | string>) => d3.sum(keys, (key) => Number(row[key]));
  if (sort === "total") table = table.sort((a, b) => totalOf(b) - totalOf(a));
  const labelWidth = Math.min(180, 12 + Math.max(...table.map((row) => measureText(String(row.group), 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      {keys.length > 1 ? (
        <div style={{ marginBottom: 10 }}>
          <Legend items={keys.map((key) => ({ id: key, label: key, color: color(key) }))} />
        </div>
      ) : null}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setHover(null)}>
          {({ width: w, height: h }) => {
            const margin = { top: 4, right: showTotals ? 56 : 12, bottom: 26, left: labelWidth };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const layers = d3.stack<Record<string, number | string>>().keys(keys).value((row, key) => Number(row[key]))(table);
            const x = d3.scaleLinear().domain([0, d3.max(table, totalOf) ?? 1]).nice().range([0, innerWidth]);
            const y = d3.scaleBand().domain(table.map((row) => String(row.group))).range([0, innerHeight]).padding(0.25);
            return (
              <>
                <svg width={w} height={h} role='img' aria-label='Stacked bars' style={{ display: "block", overflow: "visible" }}>
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    <Grid scale={x} length={innerHeight} direction='vertical' skipZero />
                    {table.map((row) => (
                      <text key={String(row.group)} x={-10} y={(y(String(row.group)) ?? 0) + y.bandwidth() / 2} dy='0.32em' textAnchor='end' fontSize={12} fontWeight={500} fill={ink.text}>
                        {String(row.group)}
                      </text>
                    ))}
                    {layers.map((layer) =>
                      layer.map((segment) => {
                        const group = String(segment.data.group);
                        const part = parts.find((entry) => entry.group === group && entry.part === layer.key);
                        const top = y(group) ?? 0;
                        const dim = hover != null && hover.part !== part;
                        return (
                          <rect
                            key={`${layer.key}-${group}`}
                            x={x(segment[0])}
                            y={top}
                            width={Math.max(0, x(segment[1]) - x(segment[0]) - 1)}
                            height={y.bandwidth()}
                            rx={Math.min(barRadius, y.bandwidth() / 2)}
                            fill={color(layer.key)}
                            opacity={dim ? 0.45 : 1}
                            onPointerEnter={() => part && setHover({ part, x: margin.left + x((segment[0] + segment[1]) / 2), y: margin.top + top })}
                          />
                        );
                      })
                    )}
                    {showTotals
                      ? table.map((row) => (
                          <text key={`total-${row.group}`} x={x(totalOf(row)) + 6} y={(y(String(row.group)) ?? 0) + y.bandwidth() / 2} dy='0.32em' fontSize={11} fontWeight={600} fill={ink.text}>
                            {formatNumber(totalOf(row), format)}
                          </text>
                        ))
                      : null}
                    <AxisBottom scale={x} y={innerHeight} format={(value: number) => formatNumber(value, format, { tick: true })} />
                  </g>
                </svg>
                {hover ? (
                  <Tooltip
                    x={hover.x}
                    y={hover.y}
                    bounds={{ width: w, height: h }}
                    title={hover.part.group}
                    rows={[{ label: hover.part.part, value: formatNumber(hover.part.value, format), color: color(hover.part.part), mark: "square" }]}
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

export default withChartTheme(StackedBars);
