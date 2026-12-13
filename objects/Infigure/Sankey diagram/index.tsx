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

// Flows between stages: each row a link from `source` to `target` carrying
// `value`. Nodes stand in columns by how many steps they are from a start;
// each is as tall as what flows through it. Hover a node or link to follow it.

type SankeyProps = ChartProps & {
  colors?: string;
  format?: "number" | "count" | "compact" | "percent" | "usd" | "compact-usd";
  nodeWidth?: number;
  nodeGap?: number;
  /** Colour links by where they come from, or leave them neutral. */
  linkColor?: "source" | "neutral";
  showValues?: boolean;
};

type Link = { source: string; target: string; value: number };
type PlacedNode = { id: string; column: number; value: number; x: number; y0: number; y1: number; inOffset: number; outOffset: number };
type PlacedLink = Link & { width: number; sy: number; ty: number; sx: number; tx: number };

/** Columns by longest path from a node with nothing flowing in. */
const columnsOf = (ids: string[], links: Link[]) => {
  const column = new Map(ids.map((id) => [id, 0]));
  for (let pass = 0; pass < ids.length; pass += 1) {
    let moved = false;
    for (const link of links) {
      const next = (column.get(link.source) ?? 0) + 1;
      if (next > (column.get(link.target) ?? 0) && next < ids.length) {
        column.set(link.target, next);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return column;
};

const layout = (links: Link[], width: number, height: number, nodeWidth: number, nodeGap: number) => {
  const ids = Array.from(new Set(links.flatMap((link) => [link.source, link.target])));
  const column = columnsOf(ids, links);
  const depth = Math.max(1, ...column.values());
  const inflow = d3.rollup(links, (group) => d3.sum(group, (link) => link.value), (link) => link.target);
  const outflow = d3.rollup(links, (group) => d3.sum(group, (link) => link.value), (link) => link.source);
  const valueOf = (id: string) => Math.max(inflow.get(id) ?? 0, outflow.get(id) ?? 0);
  const byColumn = d3.group(ids, (id) => column.get(id) ?? 0);
  const scale = Math.min(
    ...Array.from(byColumn.values(), (members) => (height - nodeGap * Math.max(0, members.length - 1)) / Math.max(1e-9, d3.sum(members, valueOf)))
  );
  const nodes = new Map<string, PlacedNode>();
  for (const [index, members] of byColumn) {
    const used = d3.sum(members, valueOf) * scale + nodeGap * Math.max(0, members.length - 1);
    let y = (height - used) / 2;
    for (const id of members) {
      const size = valueOf(id) * scale;
      nodes.set(id, { id, column: index, value: valueOf(id), x: (index / depth) * (width - nodeWidth), y0: y, y1: y + size, inOffset: 0, outOffset: 0 });
      y += size + nodeGap;
    }
  }
  const ordered = [...links].sort((a, b) => (nodes.get(a.target)!.y0 - nodes.get(b.target)!.y0) || (nodes.get(a.source)!.y0 - nodes.get(b.source)!.y0));
  const placed: PlacedLink[] = ordered.map((link) => {
    const source = nodes.get(link.source)!;
    const target = nodes.get(link.target)!;
    const size = link.value * scale;
    const sy = source.y0 + source.outOffset + size / 2;
    source.outOffset += size;
    return { ...link, width: size, sy, ty: 0, sx: source.x + nodeWidth, tx: target.x };
  });
  const incoming = [...placed].sort((a, b) => nodes.get(a.source)!.y0 - nodes.get(b.source)!.y0);
  for (const link of incoming) {
    const target = nodes.get(link.target)!;
    link.ty = target.y0 + target.inOffset + link.width / 2;
    target.inOffset += link.width;
  }
  return { nodes: Array.from(nodes.values()), links: placed, depth };
};

function Sankey({
  data,
  width,
  height,
  colors = "",
  format = "number",
  nodeWidth = 12,
  nodeGap = 10,
  linkColor = "source",
  showValues = true,
}: SankeyProps) {
  const ink = useInk();
  const [focus, setFocus] = React.useState<{ node?: string; link?: Link; x: number; y: number } | null>(null);
  const links = React.useMemo<Link[]>(
    () =>
      toRows(data)
        .map((row) => ({
          source: readText(row.source ?? row.from, ""),
          target: readText(row.target ?? row.to, ""),
          value: toNumber(row.value),
        }))
        .filter((link) => link.source && link.target && link.source !== link.target && Number.isFinite(link.value) && link.value > 0),
    [data]
  );
  if (links.length === 0) return <Empty width={width} height={height}>Connect rows with a source, a target and a value.</Empty>;
  const ids = Array.from(new Set(links.flatMap((link) => [link.source, link.target])));
  const palette = parseList(colors);
  const color = (id: string) => {
    const index = ids.indexOf(id);
    return palette[index] ?? ink.series[index % ink.series.length];
  };
  const touches = (link: Link) =>
    !focus || (focus.link ? focus.link === link : link.source === focus.node || link.target === focus.node);
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setFocus(null)}>
        {({ width: w, height: h }) => {
          const margin = { top: 8, right: 120, bottom: 8, left: 8 };
          const innerWidth = Math.max(40, w - margin.left - margin.right);
          const innerHeight = Math.max(40, h - margin.top - margin.bottom);
          const placed = layout(links, innerWidth, innerHeight, Math.max(2, nodeWidth), Math.max(0, nodeGap));
          const path = (link: PlacedLink) => {
            const mid = (link.sx + link.tx) / 2;
            return `M${link.sx},${link.sy}C${mid},${link.sy} ${mid},${link.ty} ${link.tx},${link.ty}`;
          };
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Sankey diagram' style={{ display: "block", overflow: "visible" }}>
                <g transform={`translate(${margin.left},${margin.top})`}>
                  {placed.links.map((link, index) => (
                    <path
                      key={`${link.source}-${link.target}-${index}`}
                      d={path(link)}
                      fill='none'
                      stroke={linkColor === "source" ? color(link.source) : ink.context}
                      strokeOpacity={touches(link) ? 0.42 : 0.1}
                      strokeWidth={Math.max(1, link.width)}
                      onPointerEnter={() => setFocus({ link, x: margin.left + (link.sx + link.tx) / 2, y: margin.top + (link.sy + link.ty) / 2 })}
                    />
                  ))}
                  {placed.nodes.map((node) => {
                    const last = node.column === placed.depth;
                    return (
                      <g key={node.id} onPointerEnter={() => setFocus({ node: node.id, x: margin.left + node.x, y: margin.top + (node.y0 + node.y1) / 2 })}>
                        <rect x={node.x} y={node.y0} width={Math.max(2, nodeWidth)} height={Math.max(1, node.y1 - node.y0)} rx={2} fill={color(node.id)} />
                        <text
                          x={last ? node.x + nodeWidth + 6 : node.x + nodeWidth + 6}
                          y={(node.y0 + node.y1) / 2}
                          dy='0.32em'
                          fontSize={12}
                          fill={ink.text}
                          style={ink.halo}
                        >
                          {node.id}
                          {showValues ? <tspan fill={ink.muted}>{`  ${formatNumber(node.value, format)}`}</tspan> : null}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
              {focus ? (
                <Tooltip
                  x={focus.x}
                  y={focus.y}
                  bounds={{ width: w, height: h }}
                  title={focus.link ? `${focus.link.source} → ${focus.link.target}` : focus.node}
                  rows={
                    focus.link
                      ? [{ label: "Flow", value: formatNumber(focus.link.value, format), color: color(focus.link.source), mark: "square" }]
                      : [
                          { label: "In", value: formatNumber(d3.sum(links.filter((link) => link.target === focus.node), (link) => link.value), format) },
                          { label: "Out", value: formatNumber(d3.sum(links.filter((link) => link.source === focus.node), (link) => link.value), format) },
                        ]
                  }
                />
              ) : null}
            </>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(Sankey);
