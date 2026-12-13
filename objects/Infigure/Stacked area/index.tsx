import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
  PlotArea,
  Tooltip,
  dodge,
  edgeAnchor,
  measureText,
  parseList,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

// A stacked area labelled in place: a band names itself where it is thick
// enough, thin bands are named at the right edge. One annotation, a hover
// readout of every layer, and a switch between amounts, shares and a
// stream around a centre line.

type StackedAreaProps = {
  data?: unknown;
  width?: number;
  height?: number;
  unit?: string;
  order?: string;
  colors?: string;
  annotationX?: number;
  annotation?: string;
  mode?: "absolute" | "share" | "stream";
};

const ENERGY_COLORS: Record<string, string> = {
  Oil: "#8a5a44",
  Coal: "#4a4e57",
  Gas: "#d9822b",
  Nuclear: "#9b6fd6",
  Hydropower: "#3d7cc9",
  Wind: "#3fa7a0",
  Solar: "#f2c12e",
  "Other renewables": "#6aa84f",
};

function StackedArea({
  data,
  width,
  height,
  unit = "TWh",
  order = "Oil, Coal, Gas, Nuclear, Hydropower, Wind, Solar, Other renewables",
  colors = "",
  annotationX = 2020,
  annotation = "Covid-19 cut demand",
  mode: modeSetting = "absolute",
}: StackedAreaProps) {
  const INK = useInk();
  const mode = modeSetting === "share" || modeSetting === "stream" ? modeSetting : "absolute";
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);

  const { table, keys } = React.useMemo(() => {
    const rows = toRows(data)
      .map((row) => ({
        x: toNumber(row.x),
        series: toText(row.series),
        y: toNumber(row.y),
      }))
      .filter(
        (row) => Number.isFinite(row.x) && row.series && Number.isFinite(row.y)
      );
    const seen = Array.from(new Set(rows.map((row) => row.series)));
    const preferred = parseList(order).filter((name) => seen.includes(name));
    const keys = [
      ...preferred,
      ...seen.filter((name) => !preferred.includes(name)),
    ];
    const byX = d3.rollup(
      rows,
      (group) => Object.fromEntries(group.map((row) => [row.series, row.y])),
      (row) => row.x
    );
    const table = Array.from(byX, ([x, values]) => ({
      x,
      ...Object.fromEntries(keys.map((key) => [key, values[key] ?? 0])),
    })).sort((a, b) => a.x - b.x) as Array<Record<string, number>>;
    return { table, keys };
  }, [data, order]);

  const custom = parseList(colors);
  const colorOf = (key: string, index: number) =>
    custom[index] ??
    ENERGY_COLORS[key] ??
    INK.series[index % INK.series.length];

  return (
    <div
      style={{
        position: "relative",
        width: width ?? "100%",
        height: height ?? "100%",
      }}
    >
      <PlotArea onPointerLeave={() => setHoverIndex(null)}>
        {({ width: w, height: h }) => {
          if (table.length < 2) return null;
          const stack = d3
            .stack<Record<string, number>>()
            .keys(keys)
            .offset(
              mode === "share"
                ? d3.stackOffsetExpand
                : mode === "stream"
                  ? d3.stackOffsetWiggle
                  : d3.stackOffsetNone
            );
          if (mode === "stream") stack.order(d3.stackOrderInsideOut);
          const layers = stack(table);

          // Which bands can carry their name inside, and where.
          const provisionalRight = Math.min(
            w * 0.3,
            24 + Math.max(0, ...keys.map((key) => measureText(key, 12, 600)))
          );
          const innerWidthGuess = Math.max(1, w - 44 - provisionalRight);
          const yMin =
            mode === "stream"
              ? (d3.min(layers, (layer) => d3.min(layer, (point) => point[0])) ?? 0)
              : 0;
          const yMax =
            mode === "share"
              ? 1
              : mode === "stream"
                ? (d3.max(layers, (layer) => d3.max(layer, (point) => point[1])) ?? 1)
                : (d3.max(layers[layers.length - 1], (point) => point[1]) ?? 1);
          const y = d3
            .scaleLinear()
            .domain([yMin, yMax])
            .nice(5)
            .range([Math.max(1, h - 34), 0]);
          const xGuess = d3
            .scaleLinear()
            .domain(d3.extent(table, (row) => row.x) as [number, number])
            .range([0, innerWidthGuess]);
          const placements = layers.map((layer) => {
            const start = Math.floor(layer.length * 0.55);
            let best = { index: -1, thickness: 0 };
            for (let i = start; i < layer.length - 2; i += 1) {
              const thickness = y(layer[i][0]) - y(layer[i][1]);
              if (thickness > best.thickness) best = { index: i, thickness };
            }
            return best;
          });
          const inside = placements.map(
            (placement, index) =>
              placement.thickness >= 22 &&
              measureText(keys[index], 13, 700) < innerWidthGuess * 0.3
          );
          const needsRight = inside.some((value) => !value);
          const outsideWidth = Math.max(
            0,
            ...keys
              .filter((_, index) => !inside[index])
              .map((key) => measureText(key, 12, 600))
          );
          const margin = {
            top: 6,
            right: needsRight ? Math.min(w * 0.3, outsideWidth + 24) : 8,
            bottom: 28,
            left: 44,
          };
          const innerWidth = Math.max(1, w - margin.left - margin.right);
          const innerHeight = Math.max(1, h - margin.top - margin.bottom);
          const x = d3
            .scaleLinear()
            .domain(xGuess.domain())
            .range([0, innerWidth]);
          y.range([innerHeight, 0]);
          const area = d3
            .area<d3.SeriesPoint<Record<string, number>>>()
            .x((point) => x(point.data.x))
            .y0((point) => y(point[0]))
            .y1((point) => y(point[1]))
            .curve(d3.curveMonotoneX);
          const tickFormat =
            mode === "share" ? d3.format(".0%") : d3.format("~s");
          const value = mode === "share" ? d3.format(".1%") : d3.format(",.0f");
          // A stream has no baseline, so no value axis.
          const yTicks = mode === "stream" ? [] : y.ticks(5);
          const xTicks = x
            .ticks(Math.max(2, Math.floor(innerWidth / 90)))
            .filter(Number.isInteger);

          const outsideIndexes = keys
            .map((_, index) => index)
            .filter((index) => !inside[index]);
          const lastPoint = (index: number) =>
            layers[index][layers[index].length - 1];
          const outsideAnchors = outsideIndexes.map((index) =>
            y((lastPoint(index)[0] + lastPoint(index)[1]) / 2)
          );
          const outsidePlaced = dodge(outsideAnchors, 15, 6, innerHeight - 4);

          const annotationIndex = table.findIndex(
            (row) => row.x === annotationX
          );
          const top = layers[layers.length - 1];
          const active = hoverIndex === null ? null : table[hoverIndex];

          const locate = (event: React.PointerEvent<SVGRectElement>) => {
            const bounds = (
              event.currentTarget as SVGRectElement
            ).getBoundingClientRect();
            const scale = bounds.width / innerWidth || 1;
            const target = x.invert((event.clientX - bounds.left) / scale);
            setHoverIndex(
              Math.max(
                0,
                Math.min(
                  table.length - 1,
                  d3.bisectCenter(
                    table.map((row) => row.x),
                    target
                  )
                )
              )
            );
          };

          return (
            <>
              <svg
                width={w}
                height={h}
                style={{ display: "block", overflow: "visible" }}
              >
                <g transform={`translate(${margin.left},${margin.top})`}>
                  {yTicks.map((tick) => (
                    <line
                      key={tick}
                      x1={0}
                      x2={innerWidth}
                      y1={y(tick)}
                      y2={y(tick)}
                      stroke={INK.grid}
                    />
                  ))}
                  {layers.map((layer, index) => (
                    <path
                      key={layer.key}
                      d={area(layer) ?? ""}
                      fill={colorOf(layer.key, index)}
                      stroke={INK.surface}
                      strokeWidth={0.75}
                      style={{ transition: "d 420ms cubic-bezier(.2,.7,.2,1)" }}
                    />
                  ))}
                  {yTicks.map((tick) => (
                    <g key={tick} transform={`translate(0,${y(tick)})`}>
                      {tick > 0 ? (
                        <line
                          x1={0}
                          x2={innerWidth}
                          stroke={INK.surface}
                          strokeOpacity={0.55}
                          strokeDasharray='1 3'
                        />
                      ) : null}
                      <text
                        x={-8}
                        dy='0.32em'
                        textAnchor='end'
                        fontSize={11}
                        fill={INK.faint}
                        style={NUMERIC}
                      >
                        {tickFormat(tick)}
                      </text>
                    </g>
                  ))}
                  <line
                    x1={0}
                    x2={innerWidth}
                    y1={innerHeight}
                    y2={innerHeight}
                    stroke={INK.text}
                  />
                  {xTicks.map((tick) => (
                    <g
                      key={tick}
                      transform={`translate(${x(tick)},${innerHeight})`}
                    >
                      <line y1={0} y2={5} stroke={INK.text} />
                      <text
                        y={18}
                        textAnchor={edgeAnchor(x(tick), innerWidth)}
                        fontSize={11}
                        fill={INK.muted}
                        style={NUMERIC}
                      >
                        {tick}
                      </text>
                    </g>
                  ))}
                  {layers.map((layer, index) => {
                    if (!inside[index]) return null;
                    const point = layer[placements[index].index];
                    return (
                      <text
                        key={layer.key}
                        x={x(point.data.x)}
                        y={(y(point[0]) + y(point[1])) / 2}
                        dy='0.35em'
                        textAnchor='middle'
                        fontSize={13}
                        fontWeight={700}
                        fill='#ffffff'
                        style={{ paintOrder: "stroke", pointerEvents: "none" }}
                        stroke='rgba(0,0,0,0.12)'
                        strokeWidth={2}
                      >
                        {layer.key}
                      </text>
                    );
                  })}
                  {outsideIndexes.map((index, i) => (
                    <g
                      key={keys[index]}
                      transform={`translate(${innerWidth + 8},${outsidePlaced[i]})`}
                    >
                      <rect
                        x={0}
                        y={-4}
                        width={8}
                        height={8}
                        rx={1.5}
                        fill={colorOf(keys[index], index)}
                      />
                      <text
                        x={13}
                        dy='0.35em'
                        fontSize={12}
                        fontWeight={600}
                        fill={INK.muted}
                      >
                        {keys[index]}
                      </text>
                    </g>
                  ))}
                  {annotation &&
                  mode === "absolute" &&
                  annotationIndex >= 0 &&
                  !active ? (
                    <g
                      transform={`translate(${x(annotationX!)},${y(top[annotationIndex][1])})`}
                      style={{ pointerEvents: "none" }}
                    >
                      <path d='M0,-6 L0,-26' stroke={INK.text} />
                      <path
                        d='M-3.5,-10 L0,-6 L3.5,-10'
                        fill='none'
                        stroke={INK.text}
                      />
                      <text
                        x={x(annotationX!) > innerWidth * 0.7 ? 8 : 0}
                        y={-32}
                        textAnchor={
                          x(annotationX!) > innerWidth * 0.7 ? "end" : "middle"
                        }
                        fontSize={12}
                        fill={INK.text}
                        fontWeight={500}
                        style={INK.halo}
                      >
                        {annotation}
                      </text>
                    </g>
                  ) : null}
                  {active ? (
                    <line
                      x1={x(active.x)}
                      x2={x(active.x)}
                      y1={0}
                      y2={innerHeight}
                      stroke={INK.text}
                      strokeWidth={1}
                      style={{ pointerEvents: "none" }}
                    />
                  ) : null}
                  <rect
                    width={innerWidth}
                    height={innerHeight}
                    fill='transparent'
                    onPointerMove={locate}
                    onPointerDown={locate}
                  />
                </g>
              </svg>
              {active ? (
                <Tooltip
                  x={margin.left + x(active.x)}
                  y={margin.top + innerHeight * 0.3}
                  bounds={{ width: w, height: h }}
                  title={String(active.x)}
                  rows={[
                    ...keys
                      .map((key, index) => ({ key, index }))
                      .reverse()
                      .map(({ key, index }) => {
                        const total = keys.reduce(
                          (sum, name) => sum + (active[name] ?? 0),
                          0
                        );
                        const amount = active[key] ?? 0;
                        return {
                          label: key,
                          value:
                            mode === "share"
                              ? value(total ? amount / total : 0)
                              : value(amount),
                          color: colorOf(key, index),
                          mark: "square" as const,
                        };
                      }),
                    ...(mode === "absolute"
                      ? [
                          {
                            label: "Total",
                            value: `${value(keys.reduce((sum, key) => sum + (active[key] ?? 0), 0))} ${unit}`,
                            strong: true,
                          },
                        ]
                      : []),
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

export default withChartTheme(StackedArea);
