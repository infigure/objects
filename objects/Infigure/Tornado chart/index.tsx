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

// Two measures back to back for each label, left and right of a shared
// centre, widest at the top: how much each factor swings an outcome either
// way.

type TornadoProps = ChartProps & {
  leftLabel?: string;
  rightLabel?: string;
  leftColor?: string;
  rightColor?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  sort?: boolean;
  barRadius?: number;
};

type Entry = { label: string; left: number; right: number };

function Tornado({
  data,
  width,
  height,
  leftLabel = "Downside",
  rightLabel = "Upside",
  leftColor = "",
  rightColor = "",
  format = "number",
  sort = true,
  barRadius = 3,
}: TornadoProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<number | null>(null);
  const entries = React.useMemo<Entry[]>(() => {
    const rows = toRows(data)
      .map((row, index) => ({
        label: readText(row.label ?? row.category ?? row.name, `Item ${index + 1}`),
        left: Math.abs(toNumber(row.left ?? row.value)),
        right: Math.abs(toNumber(row.right ?? row.secondary)),
      }))
      .filter((row) => Number.isFinite(row.left) && Number.isFinite(row.right));
    return sort ? rows.sort((a, b) => b.left + b.right - (a.left + a.right)) : rows;
  }, [data, sort]);
  if (entries.length === 0) return <Empty width={width} height={height} />;
  const leftFill = leftColor || ink.negative;
  const rightFill = rightColor || ink.positive;
  const labelWidth = Math.min(160, 12 + Math.max(...entries.map((entry) => measureText(entry.label, 12, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      <div style={{ marginBottom: 10 }}>
        <Legend items={[{ id: "left", label: leftLabel, color: leftFill }, { id: "right", label: rightLabel, color: rightFill }]} />
      </div>
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setActive(null)}>
          {({ width: w, height: h }) => {
            const margin = { top: 4, right: 48, bottom: 8, left: labelWidth + 48 };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const max = d3.max(entries, (entry) => Math.max(entry.left, entry.right)) ?? 1;
            const half = d3.scaleLinear().domain([0, max]).range([0, innerWidth / 2]);
            const y = d3.scaleBand().domain(entries.map((entry) => entry.label)).range([0, innerHeight]).padding(0.22);
            const mid = innerWidth / 2;
            return (
              <>
                <svg width={w} height={h} role='img' aria-label='Tornado chart' style={{ display: "block", overflow: "visible" }}>
                  <g transform={`translate(${margin.left},${margin.top})`}>
                    {entries.map((entry, index) => {
                      const top = y(entry.label) ?? 0;
                      const bar = y.bandwidth();
                      return (
                        <g key={entry.label} opacity={active != null && active !== index ? 0.4 : 1} onPointerEnter={() => setActive(index)}>
                          <text x={-48 - 8} y={top + bar / 2} dy='0.32em' textAnchor='end' fontSize={12} fontWeight={500} fill={ink.text}>
                            {entry.label}
                          </text>
                          <rect x={mid - half(entry.left)} y={top} width={half(entry.left)} height={bar} rx={Math.min(barRadius, bar / 2)} fill={leftFill} />
                          <rect x={mid} y={top} width={half(entry.right)} height={bar} rx={Math.min(barRadius, bar / 2)} fill={rightFill} />
                          <text x={mid - half(entry.left) - 6} y={top + bar / 2} dy='0.32em' textAnchor='end' fontSize={11} fill={ink.muted}>
                            {formatNumber(entry.left, format)}
                          </text>
                          <text x={mid + half(entry.right) + 6} y={top + bar / 2} dy='0.32em' fontSize={11} fill={ink.muted}>
                            {formatNumber(entry.right, format)}
                          </text>
                        </g>
                      );
                    })}
                    <line x1={mid} x2={mid} y1={-4} y2={innerHeight + 4} stroke={ink.rule} />
                  </g>
                </svg>
                {active != null ? (
                  <Tooltip
                    x={margin.left + mid}
                    y={margin.top + (y(entries[active].label) ?? 0)}
                    bounds={{ width: w, height: h }}
                    title={entries[active].label}
                    rows={[
                      { label: leftLabel, value: formatNumber(entries[active].left, format), color: leftFill, mark: "square" },
                      { label: rightLabel, value: formatNumber(entries[active].right, format), color: rightFill, mark: "square" },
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

export default withChartTheme(Tornado);
