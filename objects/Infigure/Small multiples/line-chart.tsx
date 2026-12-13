import React from "react";
import * as d3 from "d3";

import {
  Figure,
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
} from "../Chart primitives/parts/figure";

// A line chart in two layers. `LineChart` draws series into a box it is given
// — shared domains, a crosshair it can be told where to put, a shaded band —
// and is exported for other files to compose: another file's small multiples
// import it by address. The default export is the chart as a Template: a
// titled figure, labelled at the line ends, with a tooltip.

export type LinePoint = { x: number; y: number };

/**
 * Series colours for lines that carry their names as text: every one dark
 * enough to read as a label on white, which rules out the categorical yellow.
 */
export const LINE_COLORS = [
  "#4269d0",
  "#e8590c",
  "#2f9e44",
  "#ae3ec9",
  "#1098ad",
  "#c2255c",
  "#868e96",
];

/** A series' colour: its own, the accent when it is alone, else its place in `LINE_COLORS`. */
export const seriesColor = (
  entry: { color?: string },
  index: number,
  count: number,
  accent: string
) =>
  entry.color ??
  (count === 1 ? accent : LINE_COLORS[index % LINE_COLORS.length]);

export type LineSeries = {
  id: string;
  label: string;
  points: LinePoint[];
  color?: string;
  /** Context series draw quietly behind the focus ones and take no label. */
  role?: "focus" | "context";
};

export type LineChartProps = {
  series: LineSeries[];
  width: number;
  height: number;
  xDomain?: [number, number];
  yDomain?: [number, number];
  accent?: string;
  unit?: string;
  area?: boolean;
  showXAxis?: boolean;
  showYAxis?: boolean;
  yTickCount?: number;
  endLabels?: boolean;
  band?: { from: number; to: number; label?: string } | null;
  /** Where the crosshair is; controlled, so several charts can share one. */
  hoverX?: number | null;
  /** The x under the pointer, and where it is in the chart's own box. */
  onHoverX?: (
    x: number | null,
    position?: { left: number; top: number }
  ) => void;
  formatY?: (value: number) => string;
};

/** Series from rows of `x`, `y` and an optional `series` column. */
export const seriesFromRows = (
  data: unknown,
  labelForSingle = "Value"
): LineSeries[] => {
  const rows = toRows(data)
    .map((row) => ({
      series: toText(row.series) || labelForSingle,
      x: toNumber(row.x),
      y: toNumber(row.y),
    }))
    .filter((row) => Number.isFinite(row.x) && Number.isFinite(row.y));
  return Array.from(
    d3.group(rows, (row) => row.series),
    ([label, points]) => ({
      id: label,
      label,
      points: points.map(({ x, y }) => ({ x, y })).sort((a, b) => a.x - b.x),
    })
  );
};

export function LineChart({
  series,
  width,
  height,
  xDomain,
  yDomain,
  accent = LINE_COLORS[0],
  unit = "",
  area = false,
  showXAxis = true,
  showYAxis = true,
  yTickCount,
  endLabels = false,
  band = null,
  hoverX = null,
  onHoverX,
  formatY = d3.format(",.1~f"),
}: LineChartProps) {
  const INK = useInk();
  const focus = series.filter((entry) => entry.role !== "context");
  const context = series.filter((entry) => entry.role === "context");
  const all = series.flatMap((entry) => entry.points);
  if (all.length === 0 || width <= 0 || height <= 0) return null;

  const colorOf = (entry: LineSeries, index: number) =>
    seriesColor(entry, index, focus.length, accent);
  const labelWidth = endLabels
    ? Math.min(
        width * 0.3,
        16 +
          Math.max(...focus.map((entry) => measureText(entry.label, 12, 650)))
      )
    : 8;
  const margin = {
    top: 16,
    right: labelWidth,
    bottom: showXAxis ? 24 : 4,
    left: 0,
  };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);
  const x = d3
    .scaleLinear()
    .domain(xDomain ?? (d3.extent(all, (point) => point.x) as [number, number]))
    .range([0, innerWidth]);
  const y = d3
    .scaleLinear()
    .domain(
      yDomain ?? [
        Math.min(0, d3.min(all, (point) => point.y) ?? 0),
        d3.max(all, (point) => point.y) ?? 1,
      ]
    )
    .nice(yTickCount ?? 4)
    .range([innerHeight, 0]);
  const line = d3
    .line<LinePoint>()
    .x((point) => x(point.x))
    .y((point) => y(point.y))
    .curve(d3.curveMonotoneX);
  const fill = d3
    .area<LinePoint>()
    .x((point) => x(point.x))
    .y0(innerHeight)
    .y1((point) => y(point.y))
    .curve(d3.curveMonotoneX);
  const yTicks = y.ticks(yTickCount ?? (innerHeight < 160 ? 3 : 5));
  const xTicks = x
    .ticks(Math.max(2, Math.floor(innerWidth / 90)))
    .filter(Number.isInteger);
  const xs = Array.from(new Set(all.map((point) => point.x))).sort(
    (a, b) => a - b
  );
  const pointAt = (entry: LineSeries, at: number) =>
    entry.points.find((point) => point.x === at) ?? null;
  const lasts = focus.map((entry) => entry.points[entry.points.length - 1]);
  const labelY = dodge(
    lasts.map((point) => y(point.y)),
    16,
    6,
    innerHeight - 6
  );
  const hasBand =
    band &&
    Number.isFinite(band.from) &&
    Number.isFinite(band.to) &&
    band.to > band.from;

  return (
    <svg
      width={width}
      height={height}
      style={{ display: "block", overflow: "visible" }}
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {hasBand ? (
          <g>
            <rect
              x={Math.max(0, x(band!.from))}
              width={Math.max(
                1,
                Math.min(innerWidth, x(band!.to)) - Math.max(0, x(band!.from))
              )}
              y={0}
              height={innerHeight}
              fill={INK.wash}
            />
            {band!.label ? (
              <text
                x={Math.max(0, x(band!.from)) - 4}
                y={11}
                textAnchor='end'
                fontSize={11}
                fill={INK.muted}
                style={INK.halo}
              >
                {band!.label}
              </text>
            ) : null}
          </g>
        ) : null}
        {yTicks.map((tick) => (
          <line
            key={tick}
            x1={0}
            x2={innerWidth}
            y1={y(tick)}
            y2={y(tick)}
            stroke={tick === 0 ? INK.rule : INK.grid}
          />
        ))}
        {context.map((entry) => (
          <path
            key={entry.id}
            d={line(entry.points) ?? ""}
            fill='none'
            stroke={INK.context}
            strokeWidth={1}
          />
        ))}
        {focus.map((entry, index) => (
          <g key={entry.id}>
            {area ? (
              <path
                d={fill(entry.points) ?? ""}
                fill={colorOf(entry, index)}
                opacity={0.08}
              />
            ) : null}
            <path
              d={line(entry.points) ?? ""}
              fill='none'
              stroke={colorOf(entry, index)}
              strokeWidth={2}
              strokeLinejoin='round'
              strokeLinecap='round'
            />
          </g>
        ))}
        {showYAxis
          ? yTicks.map((tick, index) =>
              tick === 0 ? null : (
                <text
                  key={tick}
                  x={0}
                  y={y(tick) - 4}
                  fontSize={11}
                  fill={INK.faint}
                  style={{ ...NUMERIC, ...INK.halo }}
                >
                  {index === yTicks.length - 1 && unit
                    ? `${formatY(tick)} ${unit}`
                    : formatY(tick)}
                </text>
              )
            )
          : null}
        {showXAxis ? (
          <g transform={`translate(0,${innerHeight})`}>
            {xTicks.map((tick) => (
              <g key={tick} transform={`translate(${x(tick)},0)`}>
                <line y1={0} y2={4} stroke={INK.rule} />
                <text
                  y={16}
                  textAnchor={edgeAnchor(x(tick), innerWidth)}
                  fontSize={11}
                  fill={INK.muted}
                  style={NUMERIC}
                >
                  {tick}
                </text>
              </g>
            ))}
          </g>
        ) : null}
        {hoverX === null ? (
          focus.map((entry, index) => {
            const last = lasts[index];
            return (
              <circle
                key={entry.id}
                cx={x(last.x)}
                cy={y(last.y)}
                r={3}
                fill={colorOf(entry, index)}
              />
            );
          })
        ) : (
          <g style={{ pointerEvents: "none" }}>
            <line
              x1={x(hoverX)}
              x2={x(hoverX)}
              y1={0}
              y2={innerHeight}
              stroke={INK.muted}
              strokeDasharray='2 2'
            />
            {focus.map((entry, index) => {
              const point = pointAt(entry, hoverX);
              return point ? (
                <circle
                  key={entry.id}
                  cx={x(point.x)}
                  cy={y(point.y)}
                  r={3.5}
                  fill={INK.surface}
                  stroke={colorOf(entry, index)}
                  strokeWidth={1.75}
                />
              ) : null;
            })}
          </g>
        )}
        {endLabels
          ? focus.map((entry, index) => (
              <text
                key={entry.id}
                x={innerWidth + 8}
                y={labelY[index]}
                dy='0.35em'
                fontSize={12}
                fontWeight={650}
                fill={colorOf(entry, index)}
              >
                {entry.label}
              </text>
            ))
          : null}
        {onHoverX ? (
          <rect
            width={innerWidth}
            height={innerHeight}
            fill='transparent'
            onPointerLeave={() => onHoverX(null)}
            onPointerMove={(event) => {
              const bounds = (
                event.currentTarget as SVGRectElement
              ).getBoundingClientRect();
              const scale = bounds.width / innerWidth || 1;
              const target = x.invert((event.clientX - bounds.left) / scale);
              const at =
                xs[
                  Math.max(
                    0,
                    Math.min(xs.length - 1, d3.bisectCenter(xs, target))
                  )
                ];
              const highest =
                d3.max(focus, (entry) => pointAt(entry, at)?.y ?? -Infinity) ??
                0;
              onHoverX(at, {
                left: margin.left + x(at),
                top: margin.top + y(Number.isFinite(highest) ? highest : 0),
              });
            }}
          />
        ) : null}
      </g>
    </svg>
  );
}

type LineChartTemplateProps = {
  data?: unknown;
  width?: number;
  height?: number;
  title?: string;
  description?: string;
  notes?: string;
  source?: string;
  unit?: string;
  include?: string;
  area?: boolean;
  accent?: string;
};

function LineChartTemplate({
  data,
  width,
  height,
  title = "Renewables now make up over half of electricity in Germany and the UK",
  description = "Share of electricity generated from renewable sources, in percent.",
  notes = "",
  source = "Ember (2026), Energy Institute, via Our World in Data",
  unit = "%",
  include = "Denmark, Germany, United Kingdom, China, United States",
  area = false,
  accent = "#4e79a7",
}: LineChartTemplateProps) {
  const [hover, setHover] = React.useState<{
    x: number;
    left: number;
    top: number;
  } | null>(null);
  const hoverX = hover?.x ?? null;
  const series = React.useMemo(() => {
    const all = seriesFromRows(data);
    const chosen = parseList(include);
    return chosen.length
      ? all.filter((entry) => chosen.includes(entry.label))
      : all;
  }, [data, include]);
  const format = d3.format(",.1~f");
  return (
    <Figure
      width={width}
      height={height}
      title={title}
      description={description}
      notes={notes}
      source={source}
    >
      <PlotArea>
        {({ width: w, height: h }) => (
          <>
            <LineChart
              series={series}
              width={w}
              height={h}
              accent={accent}
              unit={unit}
              area={area}
              endLabels={series.length > 1}
              hoverX={hoverX}
              onHoverX={(at, position) =>
                setHover(
                  at === null || !position ? null : { x: at, ...position }
                )
              }
            />
            {hover ? (
              <Tooltip
                x={hover.left}
                y={hover.top}
                bounds={{ width: w, height: h }}
                title={String(hoverX)}
                rows={series
                  .map((entry, index) => ({
                    entry,
                    index,
                    point: entry.points.find((point) => point.x === hoverX),
                  }))
                  .filter((row) => row.point)
                  .sort((a, b) => b.point!.y - a.point!.y)
                  .map(({ entry, index, point }) => ({
                    label: entry.label,
                    value: `${format(point!.y)}${unit}`,
                    color: seriesColor(entry, index, series.length, accent),
                    mark: "line" as const,
                  }))}
              />
            ) : null}
          </>
        )}
      </PlotArea>
    </Figure>
  );
}

export default LineChartTemplate;
