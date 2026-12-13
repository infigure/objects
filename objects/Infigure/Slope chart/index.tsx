import React from "react";
import * as d3 from "d3";
import {
  Empty,
  PlotArea,
  dodge,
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

// Two moments joined by a line for each label: the slope is the change, and
// lines that cross show order changing. Named labels are coloured; the rest
// stay as context.

type SlopeProps = ChartProps & {
  startLabel?: string;
  endLabel?: string;
  /** Labels to colour; empty colours every line. */
  highlight?: string;
  color?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
};

type Entry = { label: string; start: number; end: number };

function Slope({ data, width, height, startLabel = "Before", endLabel = "After", highlight = "", color = "", format = "number" }: SlopeProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<string | null>(null);
  const entries = React.useMemo<Entry[]>(
    () =>
      toRows(data)
        .map((row, index) => ({
          label: readText(row.label ?? row.category ?? row.name, `Item ${index + 1}`),
          start: toNumber(row.start ?? row.value),
          end: toNumber(row.end ?? row.secondary),
        }))
        .filter((row) => Number.isFinite(row.start) && Number.isFinite(row.end)),
    [data]
  );
  if (entries.length === 0) return <Empty width={width} height={height} />;
  const named = new Set(parseList(highlight));
  const lit = (entry: Entry, index: number) => (named.size === 0 ? ink.series[index % ink.series.length] : named.has(entry.label) ? color || ink.accent : null);
  const sideWidth = Math.min(200, 16 + Math.max(...entries.map((entry) => measureText(`${entry.label}  ${formatNumber(entry.end, format)}`, 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setActive(null)}>
        {({ width: w, height: h }) => {
          const margin = { top: 28, right: sideWidth, bottom: 12, left: sideWidth };
          const innerWidth = Math.max(40, w - margin.left - margin.right);
          const innerHeight = Math.max(1, h - margin.top - margin.bottom);
          const y = d3
            .scaleLinear()
            .domain(d3.extent(entries.flatMap((entry) => [entry.start, entry.end])) as [number, number])
            .nice()
            .range([innerHeight, 0]);
          const leftY = dodge(entries.map((entry) => y(entry.start)), 14, 0, innerHeight);
          const rightY = dodge(entries.map((entry) => y(entry.end)), 14, 0, innerHeight);
          return (
            <svg width={w} height={h} role='img' aria-label='Slope chart' style={{ display: "block", overflow: "visible" }}>
              <g transform={`translate(${margin.left},${margin.top})`}>
                <text x={0} y={-14} textAnchor='middle' fontSize={12} fontWeight={600} fill={ink.muted}>
                  {startLabel}
                </text>
                <text x={innerWidth} y={-14} textAnchor='middle' fontSize={12} fontWeight={600} fill={ink.muted}>
                  {endLabel}
                </text>
                <line y2={innerHeight} stroke={ink.rule} />
                <line x1={innerWidth} x2={innerWidth} y2={innerHeight} stroke={ink.rule} />
                {entries.map((entry, index) => {
                  const stroke = lit(entry, index);
                  const focused = active === entry.label;
                  const shown = stroke ?? ink.context;
                  const dim = active != null && !focused;
                  return (
                    <g key={entry.label} opacity={dim ? 0.3 : 1} onPointerEnter={() => setActive(entry.label)}>
                      <line x1={0} x2={innerWidth} y1={y(entry.start)} y2={y(entry.end)} stroke={shown} strokeWidth={focused || stroke ? 2.25 : 1.25} />
                      <circle cx={0} cy={y(entry.start)} r={3.5} fill={shown} />
                      <circle cx={innerWidth} cy={y(entry.end)} r={3.5} fill={shown} />
                      {stroke || focused || named.size === 0 ? (
                        <>
                          <text x={-10} y={leftY[index]} dy='0.32em' textAnchor='end' fontSize={12} fill={ink.text}>
                            {entry.label} <tspan fontWeight={600}>{formatNumber(entry.start, format)}</tspan>
                          </text>
                          <text x={innerWidth + 10} y={rightY[index]} dy='0.32em' fontSize={12} fill={ink.text}>
                            <tspan fontWeight={600}>{formatNumber(entry.end, format)}</tspan> {entry.label}
                          </text>
                        </>
                      ) : null}
                    </g>
                  );
                })}
              </g>
            </svg>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(Slope);
