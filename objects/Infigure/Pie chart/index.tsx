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

// Parts of a whole as slices, largest first. A hole makes it a donut, with the
// total written in it. Hover a slice or its key entry to read its share.

type PieProps = ChartProps & {
  /** The hole, as a share of the radius: 0 for a pie. */
  innerRadius?: number;
  padAngle?: number;
  cornerRadius?: number;
  colors?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  showLabels?: boolean;
  showLegend?: boolean;
  showTotal?: boolean;
  totalLabel?: string;
  sort?: boolean;
};

type Slice = { label: string; value: number };

function Pie({
  data,
  width,
  height,
  innerRadius = 0,
  padAngle = 0.01,
  cornerRadius = 2,
  colors = "",
  format = "number",
  showLabels = true,
  showLegend = true,
  showTotal = true,
  totalLabel = "Total",
  sort = true,
}: PieProps) {
  const ink = useInk();
  const [active, setActive] = React.useState<string | null>(null);
  const slices = React.useMemo<Slice[]>(() => {
    const rows = toRows(data)
      .map((row, index) => ({ label: readText(row.label ?? row.category ?? row.name, `Item ${index + 1}`), value: toNumber(row.value) }))
      .filter((row) => Number.isFinite(row.value) && row.value > 0);
    return sort ? rows.sort((a, b) => b.value - a.value) : rows;
  }, [data, sort]);
  const palette = parseList(colors);
  const color = (index: number) => palette[index] ?? ink.series[index % ink.series.length];
  if (slices.length === 0) return <Empty width={width} height={height} />;
  const total = d3.sum(slices, (slice) => slice.value);
  const hole = Math.max(0, Math.min(0.9, innerRadius));
  const share = (value: number) => formatNumber(value / total, "percent");
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      {showLegend ? (
        <div style={{ marginBottom: 12 }}>
          <Legend
            items={slices.map((slice, index) => ({ id: slice.label, label: slice.label, color: color(index), active: active == null || active === slice.label }))}
            onHover={setActive}
          />
        </div>
      ) : null}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setActive(null)}>
          {({ width: w, height: h }) => {
            const radius = Math.max(8, Math.min(w, h) / 2 - (showLabels ? 28 : 4));
            const arcs = d3
              .pie<Slice>()
              .value((slice) => slice.value)
              .sort(null)
              .padAngle(Math.max(0, padAngle))(slices);
            const arc = d3
              .arc<d3.PieArcDatum<Slice>>()
              .innerRadius(radius * hole)
              .outerRadius(radius)
              .cornerRadius(Math.max(0, cornerRadius));
            const labelArc = d3
              .arc<d3.PieArcDatum<Slice>>()
              .innerRadius(radius + 14)
              .outerRadius(radius + 14);
            const focused = arcs.find((entry) => entry.data.label === active);
            const [tx, ty] = focused ? arc.centroid(focused) : [0, 0];
            return (
              <>
                <svg width={w} height={h} role='img' aria-label='Pie chart' style={{ display: "block", overflow: "visible" }}>
                  <g transform={`translate(${w / 2},${h / 2})`}>
                    {arcs.map((entry, index) => (
                      <path
                        key={entry.data.label}
                        d={arc(entry) ?? undefined}
                        fill={color(index)}
                        opacity={active == null || active === entry.data.label ? 1 : 0.35}
                        stroke={ink.surface}
                        strokeWidth={1}
                        tabIndex={0}
                        aria-label={`${entry.data.label}: ${formatNumber(entry.data.value, format)}`}
                        onPointerEnter={() => setActive(entry.data.label)}
                        onFocus={() => setActive(entry.data.label)}
                        onBlur={() => setActive(null)}
                        style={{ outline: "none", transition: "opacity 120ms ease" }}
                      />
                    ))}
                    {showLabels
                      ? arcs
                          .filter((entry) => entry.endAngle - entry.startAngle > 0.22)
                          .map((entry) => {
                            const [x, y] = labelArc.centroid(entry);
                            const middle = (entry.startAngle + entry.endAngle) / 2;
                            return (
                              <text
                                key={`label-${entry.data.label}`}
                                x={x}
                                y={y}
                                dy='0.32em'
                                textAnchor={middle < Math.PI ? "start" : "end"}
                                fontSize={11.5}
                                fill={ink.muted}
                              >
                                {share(entry.data.value)}
                              </text>
                            );
                          })
                      : null}
                    {hole > 0.35 && showTotal ? (
                      <>
                        <text y={-4} textAnchor='middle' fontSize={Math.max(14, radius * hole * 0.34)} fontWeight={650} fill={ink.text}>
                          {formatNumber(total, format === "percent" ? "number" : format)}
                        </text>
                        <text y={16} textAnchor='middle' fontSize={11.5} fill={ink.muted}>
                          {totalLabel}
                        </text>
                      </>
                    ) : null}
                  </g>
                </svg>
                {focused ? (
                  <Tooltip
                    x={w / 2 + tx}
                    y={h / 2 + ty}
                    bounds={{ width: w, height: h }}
                    title={focused.data.label}
                    rows={[
                      { label: "Value", value: formatNumber(focused.data.value, format), color: color(focused.index), mark: "square" },
                      { label: "Share", value: share(focused.data.value) },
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

export default withChartTheme(Pie);
