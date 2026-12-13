import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
  PlotArea,
  Tooltip,
  edgeAnchor,
  measureText,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

// Every observation as a dot, packed so none overlap: the whole distribution
// of each group, not a summary of it. Dots are area-true by size, each group's
// median is marked, and the Find setting picks out the dots it names.

type BeeswarmProps = {
  data?: unknown;
  width?: number;
  height?: number;
  unit?: string;
  sizeLabel?: string;
  maxRadius?: number;
  find?: string;
};

type Dot = {
  label: string;
  group: string;
  value: number;
  size: number;
  r: number;
  x: number;
  y: number;
};

function Beeswarm({
  data,
  width,
  height,
  unit = " years",
  sizeLabel = "Population",
  maxRadius = 18,
  find = "",
}: BeeswarmProps) {
  const INK = useInk();
  const [hover, setHover] = React.useState<Dot | null>(null);

  const rows = React.useMemo(
    () =>
      toRows(data)
        .map((row) => ({
          label: toText(row.label),
          group: toText(row.group) || "All",
          value: toNumber(row.value),
          size: toNumber(row.size),
        }))
        .filter((row) => Number.isFinite(row.value)),
    [data]
  );
  const groups = React.useMemo(() => {
    const medians = d3.rollup(
      rows,
      (members) => d3.median(members, (member) => member.value) ?? 0,
      (row) => row.group
    );
    return Array.from(medians, ([name, median]) => ({ name, median })).sort(
      (a, b) => b.median - a.median
    );
  }, [rows]);
  const color = d3
    .scaleOrdinal<string, string>()
    .domain(groups.map((group) => group.name))
    .range(INK.series);
  const needle = find.trim().toLowerCase();

  return (
    <div
      style={{
        position: "relative",
        width: width ?? "100%",
        height: height ?? "100%",
      }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => (
          <Swarm
            w={w}
            h={h}
            rows={rows}
            groups={groups}
            color={color}
            needle={needle}
            hover={hover}
            setHover={setHover}
            unit={unit}
            sizeLabel={sizeLabel}
            maxRadius={maxRadius}
          />
        )}
      </PlotArea>
    </div>
  );
}

function Swarm({
  w,
  h,
  rows,
  groups,
  color,
  needle,
  hover,
  setHover,
  unit,
  sizeLabel,
  maxRadius,
}: {
  w: number;
  h: number;
  rows: Array<{ label: string; group: string; value: number; size: number }>;
  groups: Array<{ name: string; median: number }>;
  color: d3.ScaleOrdinal<string, string>;
  needle: string;
  hover: Dot | null;
  setHover: (dot: Dot | null) => void;
  unit: string;
  sizeLabel: string;
  maxRadius: number;
}) {
  const INK = useInk();
  const labelWidth = Math.min(
    w * 0.25,
    16 +
      Math.max(0, ...groups.map((group) => measureText(group.name, 12.5, 600)))
  );
  const margin = { top: 4, right: 12, bottom: 26, left: labelWidth };
  const innerWidth = Math.max(1, w - margin.left - margin.right);
  const innerHeight = Math.max(1, h - margin.top - margin.bottom);
  const band = innerHeight / Math.max(1, groups.length);

  const dots = React.useMemo(() => {
    const x = d3
      .scaleLinear()
      .domain(d3.extent(rows, (row) => row.value) as [number, number])
      .nice()
      .range([0, innerWidth]);
    const hasSize = rows.some((row) => Number.isFinite(row.size));
    const radius = d3
      .scaleSqrt()
      .domain([0, d3.max(rows, (row) => row.size) || 1])
      .range([0, Math.min(maxRadius, band * 0.42)]);
    const nodes: Dot[] = rows.map((row) => {
      const index = groups.findIndex((group) => group.name === row.group);
      const r =
        hasSize && Number.isFinite(row.size)
          ? Math.max(2.2, radius(row.size))
          : 3.5;
      return { ...row, r, x: x(row.value), y: band * index + band / 2 };
    });
    // A short, deterministic force layout: each dot is pulled to its value
    // and its group's centre line, and pushed off its neighbours.
    const targets = nodes.map((node) => ({ x: node.x, y: node.y }));
    const simulation = d3
      .forceSimulation(nodes as Array<Dot & d3.SimulationNodeDatum>)
      .force(
        "x",
        d3
          .forceX<Dot & d3.SimulationNodeDatum>((_, i) => targets[i].x)
          .strength(0.9)
      )
      .force(
        "y",
        d3
          .forceY<Dot & d3.SimulationNodeDatum>((_, i) => targets[i].y)
          .strength(0.08)
      )
      .force(
        "collide",
        d3
          .forceCollide<Dot & d3.SimulationNodeDatum>((node) => node.r + 0.6)
          .iterations(3)
      )
      .stop();
    for (let tick = 0; tick < 220; tick += 1) simulation.tick();
    for (const node of nodes) {
      const centre =
        groups.findIndex((group) => group.name === node.group) * band +
        band / 2;
      node.y = Math.max(
        centre - band / 2 + node.r,
        Math.min(centre + band / 2 - node.r, node.y)
      );
    }
    return { nodes, x };
  }, [rows, groups, innerWidth, band, maxRadius]);

  const { nodes, x } = dots;
  const found = needle
    ? nodes.filter((node) => node.label.toLowerCase().includes(needle))
    : [];
  const ticks = x.ticks(Math.max(2, Math.floor(innerWidth / 80)));
  const number = d3.format(",.1f");
  const people = (value: number) =>
    d3
      .format(".3~s")(value)
      .replace("G", "bn")
      .replace("M", "m")
      .replace("k", "k");

  return (
    <>
      <svg
        width={w}
        height={h}
        style={{ display: "block", overflow: "visible" }}
      >
        <g transform={`translate(${margin.left},${margin.top})`}>
          {ticks.map((tick) => (
            <g key={tick} transform={`translate(${x(tick)},0)`}>
              <line y1={0} y2={innerHeight} stroke={INK.grid} />
              <text
                y={innerHeight + 17}
                textAnchor={edgeAnchor(x(tick), innerWidth, 10)}
                fontSize={11}
                fill={INK.faint}
                style={NUMERIC}
              >
                {tick === ticks[ticks.length - 1] ? `${tick}${unit}` : tick}
              </text>
            </g>
          ))}
          {groups.map((group, index) => (
            <g key={group.name} transform={`translate(0,${band * index})`}>
              {index > 0 ? (
                <line x1={-labelWidth} x2={innerWidth} stroke={INK.grid} />
              ) : null}
              <text
                x={-14}
                y={band / 2}
                dy='0.35em'
                textAnchor='end'
                fontSize={12.5}
                fontWeight={600}
                fill={INK.text}
              >
                {group.name}
              </text>
            </g>
          ))}
          {nodes.map((node) => {
            const dimmed =
              (needle && !found.includes(node)) || (hover && hover !== node);
            return (
              <circle
                key={`${node.group}-${node.label}`}
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill={color(node.group)}
                fillOpacity={dimmed ? 0.18 : 0.85}
                stroke={INK.surface}
                strokeWidth={0.75}
                onPointerEnter={() => setHover(node)}
              />
            );
          })}
          {groups.map((group, index) => (
            <g
              key={`median-${group.name}`}
              transform={`translate(${x(group.median)},${band * index})`}
              style={{ pointerEvents: "none" }}
            >
              <line
                y1={band * 0.12}
                y2={band * 0.88}
                stroke={INK.text}
                strokeWidth={1.5}
              />
              <text
                y={band * 0.12 - 2}
                x={4}
                fontSize={10.5}
                fill={INK.muted}
                style={{ ...NUMERIC, ...INK.halo }}
              >
                {index === 0
                  ? `Median ${number(group.median)}`
                  : number(group.median)}
              </text>
            </g>
          ))}
          {found.slice(0, 6).map((node) => (
            <g key={`found-${node.label}`} style={{ pointerEvents: "none" }}>
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r + 2}
                fill='none'
                stroke={INK.text}
                strokeWidth={1.25}
              />
              <text
                x={node.x}
                y={node.y - node.r - 6}
                textAnchor='middle'
                fontSize={11.5}
                fontWeight={650}
                fill={INK.text}
                style={INK.halo}
              >
                {node.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
      {hover ? (
        <Tooltip
          x={margin.left + hover.x}
          y={margin.top + hover.y}
          bounds={{ width: w, height: h }}
          title={hover.label}
          rows={[
            {
              label: hover.group,
              value: `${number(hover.value)}${unit}`,
              color: color(hover.group),
              mark: "dot",
            },
            ...(Number.isFinite(hover.size)
              ? [{ label: sizeLabel, value: people(hover.size) }]
              : []),
          ]}
        />
      ) : null}
    </>
  );
}

export default withChartTheme(Beeswarm);
