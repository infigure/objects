import React from "react";
import * as d3 from "d3";
import {
  Empty,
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
import { groupValues, summarise } from "../Chart primitives/parts/stats";

// One histogram per group, on shared bins and a shared scale, so the groups'
// shapes compare directly. Each panel marks its median.

type DistributionMultiplesProps = ChartProps & {
  binCount?: number;
  color?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  minPanelWidth?: number;
  showMedian?: boolean;
};

function DistributionMultiples({ data, width, height, binCount = 12, color = "", format = "number", minPanelWidth = 180, showMedian = true }: DistributionMultiplesProps) {
  const ink = useInk();
  const [hover, setHover] = React.useState<{ group: string; x0: number; x1: number; count: number; x: number; y: number } | null>(null);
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
  const x0 = d3.scaleLinear().domain(d3.extent(all) as [number, number]).nice(Math.max(2, binCount));
  const bin = d3.bin().domain(x0.domain() as [number, number]).thresholds(x0.ticks(Math.max(2, Math.round(binCount))));
  const panels = groups.map((group) => ({ ...group, bins: bin(group.values), median: summarise(group.values)!.median }));
  const yMax = d3.max(panels, (panel) => d3.max(panel.bins, (entry) => entry.length)) ?? 1;
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const columns = Math.max(1, Math.min(panels.length, Math.floor(w / Math.max(100, minPanelWidth))));
          const rows = Math.ceil(panels.length / columns);
          const cellWidth = w / columns;
          const cellHeight = h / rows;
          const inner = { left: 8, right: 8, top: 22, bottom: 22 };
          const panelWidth = Math.max(1, cellWidth - inner.left - inner.right);
          const panelHeight = Math.max(1, cellHeight - inner.top - inner.bottom);
          const x = x0.copy().range([0, panelWidth]);
          const y = d3.scaleLinear().domain([0, yMax]).range([panelHeight, 0]);
          const ticks = x.ticks(Math.max(2, Math.floor(panelWidth / 60)));
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Distribution small multiples' style={{ display: "block" }}>
                {panels.map((panel, index) => {
                  const left = (index % columns) * cellWidth + inner.left;
                  const top = Math.floor(index / columns) * cellHeight + inner.top;
                  return (
                    <g key={panel.group} transform={`translate(${left},${top})`}>
                      <text y={-8} fontSize={12.5} fontWeight={600} fill={ink.text}>
                        {panel.group}
                      </text>
                      {panel.bins.map((entry, i) => (
                        <rect
                          key={i}
                          x={x(entry.x0 ?? 0) + 0.5}
                          y={y(entry.length)}
                          width={Math.max(0, x(entry.x1 ?? 0) - x(entry.x0 ?? 0) - 1)}
                          height={panelHeight - y(entry.length)}
                          fill={fill}
                          opacity={hover && hover.group === panel.group && hover.x0 === entry.x0 ? 1 : 0.8}
                          onPointerEnter={() =>
                            setHover({ group: panel.group, x0: entry.x0 ?? 0, x1: entry.x1 ?? 0, count: entry.length, x: left + x(((entry.x0 ?? 0) + (entry.x1 ?? 0)) / 2), y: top + y(entry.length) })
                          }
                        />
                      ))}
                      <line x2={panelWidth} y1={panelHeight} y2={panelHeight} stroke={ink.rule} />
                      {showMedian ? <line x1={x(panel.median)} x2={x(panel.median)} y1={0} y2={panelHeight} stroke={ink.text} strokeDasharray='3 3' /> : null}
                      {ticks.map((tick) => (
                        <text key={tick} x={x(tick)} y={panelHeight + 14} textAnchor='middle' fontSize={10.5} fill={ink.muted}>
                          {formatNumber(tick, format, { tick: true })}
                        </text>
                      ))}
                    </g>
                  );
                })}
              </svg>
              {hover ? (
                <Tooltip
                  x={hover.x}
                  y={hover.y}
                  bounds={{ width: w, height: h }}
                  title={hover.group}
                  rows={[
                    { label: "Range", value: `${formatNumber(hover.x0, format)}–${formatNumber(hover.x1, format)}` },
                    { label: "Count", value: formatNumber(hover.count, "count"), color: fill, mark: "square" },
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

export default withChartTheme(DistributionMultiples);
