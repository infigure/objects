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

// One pie per group, sharing one key, so the same part reads the same colour
// in every pie. A hole makes them donuts.

type MultiplePiesProps = ChartProps & {
  innerRadius?: number;
  padAngle?: number;
  colors?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  minPanelWidth?: number;
  showLegend?: boolean;
};

type Part = { group: string; label: string; value: number };

function MultiplePies({
  data,
  width,
  height,
  innerRadius = 0,
  padAngle = 0.01,
  colors = "",
  format = "number",
  minPanelWidth = 140,
  showLegend = true,
}: MultiplePiesProps) {
  const ink = useInk();
  const [hover, setHover] = React.useState<{ part: Part; x: number; y: number } | null>(null);
  const [activeLabel, setActiveLabel] = React.useState<string | null>(null);
  const parts = React.useMemo<Part[]>(
    () =>
      toRows(data)
        .map((row) => ({
          group: readText(row.group ?? row.facet, "All"),
          label: readText(row.label ?? row.category ?? row.part, "—"),
          value: toNumber(row.value),
        }))
        .filter((part) => Number.isFinite(part.value) && part.value > 0),
    [data]
  );
  const labels = Array.from(new Set(parts.map((part) => part.label)));
  const groups = Array.from(d3.group(parts, (part) => part.group));
  const palette = parseList(colors);
  const color = (label: string) => {
    const index = labels.indexOf(label);
    return palette[index] ?? ink.series[index % ink.series.length];
  };
  if (parts.length === 0) return <Empty width={width} height={height} />;
  const hole = Math.max(0, Math.min(0.9, innerRadius));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", display: "flex", flexDirection: "column", fontFamily: ink.font }}>
      {showLegend ? (
        <div style={{ marginBottom: 12 }}>
          <Legend
            items={labels.map((label) => ({ id: label, label, color: color(label), active: activeLabel == null || activeLabel === label }))}
            onHover={setActiveLabel}
          />
        </div>
      ) : null}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setHover(null)}>
          {({ width: w, height: h }) => {
            const columns = Math.max(1, Math.min(groups.length, Math.floor(w / Math.max(80, minPanelWidth))));
            const rows = Math.ceil(groups.length / columns);
            const cellWidth = w / columns;
            const cellHeight = h / rows;
            const radius = Math.max(8, Math.min(cellWidth, cellHeight - 22) / 2 - 6);
            const arc = d3
              .arc<d3.PieArcDatum<Part>>()
              .innerRadius(radius * hole)
              .outerRadius(radius);
            return (
              <>
                <svg width={w} height={h} role='img' aria-label='Multiple pies' style={{ display: "block" }}>
                  {groups.map(([group, members], index) => {
                    const cx = (index % columns) * cellWidth + cellWidth / 2;
                    const cy = Math.floor(index / columns) * cellHeight + 18 + (cellHeight - 18) / 2;
                    const total = d3.sum(members, (part) => part.value);
                    const arcs = d3
                      .pie<Part>()
                      .value((part) => part.value)
                      .sort((a, b) => labels.indexOf(a.label) - labels.indexOf(b.label))
                      .padAngle(Math.max(0, padAngle))(members);
                    return (
                      <g key={group}>
                        <text x={cx} y={Math.floor(index / columns) * cellHeight + 13} textAnchor='middle' fontSize={12.5} fontWeight={600} fill={ink.text}>
                          {group}
                        </text>
                        <g transform={`translate(${cx},${cy})`}>
                          {arcs.map((entry) => {
                            const [ax, ay] = arc.centroid(entry);
                            const dim = (activeLabel && activeLabel !== entry.data.label) || (hover && hover.part !== entry.data);
                            return (
                              <path
                                key={entry.data.label}
                                d={arc(entry) ?? undefined}
                                fill={color(entry.data.label)}
                                opacity={dim ? 0.35 : 1}
                                stroke={ink.surface}
                                strokeWidth={1}
                                onPointerEnter={() => setHover({ part: entry.data, x: cx + ax, y: cy + ay })}
                              />
                            );
                          })}
                          {hole > 0.35 ? (
                            <text dy='0.32em' textAnchor='middle' fontSize={Math.max(11, radius * hole * 0.32)} fontWeight={650} fill={ink.text}>
                              {formatNumber(total, format === "percent" ? "number" : format)}
                            </text>
                          ) : null}
                        </g>
                      </g>
                    );
                  })}
                </svg>
                {hover ? (
                  <Tooltip
                    x={hover.x}
                    y={hover.y}
                    bounds={{ width: w, height: h }}
                    title={`${hover.part.group} · ${hover.part.label}`}
                    rows={[
                      { label: "Value", value: formatNumber(hover.part.value, format), color: color(hover.part.label), mark: "square" },
                      {
                        label: "Share",
                        value: formatNumber(
                          hover.part.value / d3.sum(parts.filter((part) => part.group === hover.part.group), (part) => part.value),
                          "percent"
                        ),
                      },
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

export default withChartTheme(MultiplePies);
