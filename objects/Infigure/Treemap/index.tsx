import React from "react";
import * as d3 from "d3";
import {
  Empty,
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

// A whole as nested rectangles, each sized by its value. Rows with a `group`
// are boxed inside their group, coloured by it; without one, by row.

type TreemapProps = ChartProps & {
  colors?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  padding?: number;
  radius?: number;
  showValues?: boolean;
};

type Leaf = { label: string; group: string; value: number };
type Node = { name: string; children?: Node[]; leaf?: Leaf };

function Treemap({ data, width, height, colors = "", format = "number", padding = 2, radius = 3, showValues = true }: TreemapProps) {
  const ink = useInk();
  const [hover, setHover] = React.useState<{ leaf: Leaf; x: number; y: number } | null>(null);
  const leaves = React.useMemo<Leaf[]>(
    () =>
      toRows(data)
        .map((row, index) => ({
          label: readText(row.label ?? row.name ?? row.category, `Item ${index + 1}`),
          group: readText(row.group ?? row.parent, ""),
          value: toNumber(row.value),
        }))
        .filter((leaf) => Number.isFinite(leaf.value) && leaf.value > 0),
    [data]
  );
  const groups = Array.from(new Set(leaves.map((leaf) => leaf.group)));
  const grouped = groups.some(Boolean);
  const palette = parseList(colors);
  const colorOf = (leaf: Leaf, index: number) => {
    const key = grouped ? groups.indexOf(leaf.group) : index;
    return palette[key] ?? ink.series[key % ink.series.length];
  };
  if (leaves.length === 0) return <Empty width={width} height={height} />;
  const total = d3.sum(leaves, (leaf) => leaf.value);
  const tree: Node = grouped
    ? { name: "root", children: groups.map((group) => ({ name: group, children: leaves.filter((leaf) => leaf.group === group).map((leaf) => ({ name: leaf.label, leaf })) })) }
    : { name: "root", children: leaves.map((leaf) => ({ name: leaf.label, leaf })) };
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const root = d3
            .hierarchy<Node>(tree)
            .sum((node) => node.leaf?.value ?? 0)
            .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
          d3
            .treemap<Node>()
            .size([w, h])
            .paddingInner(Math.max(0, padding))
            .paddingTop(grouped ? 18 : 0)
            .paddingOuter(grouped ? Math.max(0, padding) : 0)
            .round(true)(root);
          const cells = root.leaves() as Array<d3.HierarchyRectangularNode<Node>>;
          const parents = grouped ? ((root.children ?? []) as Array<d3.HierarchyRectangularNode<Node>>) : [];
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Treemap' style={{ display: "block" }}>
                {parents.map((parent) => (
                  <text key={`group-${parent.data.name}`} x={parent.x0 + 4} y={parent.y0 + 13} fontSize={11.5} fontWeight={600} fill={ink.muted}>
                    {parent.x1 - parent.x0 > measureText(parent.data.name, 11.5, 600) + 8 ? parent.data.name : ""}
                  </text>
                ))}
                {cells.map((cell, index) => {
                  const leaf = cell.data.leaf!;
                  const cellWidth = cell.x1 - cell.x0;
                  const cellHeight = cell.y1 - cell.y0;
                  const fits = cellWidth > measureText(leaf.label, 12, 600) + 12 && cellHeight > 22;
                  return (
                    <g
                      key={`${leaf.group}-${leaf.label}-${index}`}
                      transform={`translate(${cell.x0},${cell.y0})`}
                      onPointerEnter={() => setHover({ leaf, x: cell.x0 + cellWidth / 2, y: cell.y0 + cellHeight / 2 })}
                    >
                      <rect
                        width={Math.max(0, cellWidth)}
                        height={Math.max(0, cellHeight)}
                        rx={Math.min(radius, cellWidth / 2, cellHeight / 2)}
                        fill={colorOf(leaf, index)}
                        opacity={hover && hover.leaf !== leaf ? 0.55 : 0.92}
                      />
                      {fits ? (
                        <>
                          <text x={6} y={16} fontSize={12} fontWeight={600} fill={ink.text} style={ink.halo}>
                            {leaf.label}
                          </text>
                          {showValues && cellHeight > 38 ? (
                            <text x={6} y={31} fontSize={11} fill={ink.text} style={ink.halo}>
                              {formatNumber(leaf.value, format)}
                            </text>
                          ) : null}
                        </>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
              {hover ? (
                <Tooltip
                  x={hover.x}
                  y={hover.y}
                  bounds={{ width: w, height: h }}
                  title={hover.leaf.label}
                  rows={[
                    ...(hover.leaf.group ? [{ label: "Group", value: hover.leaf.group }] : []),
                    { label: "Value", value: formatNumber(hover.leaf.value, format) },
                    { label: "Share", value: formatNumber(hover.leaf.value / total, "percent") },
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

export default withChartTheme(Treemap);
