import React from "react";
import * as d3 from "d3";

import {
  Figure,
  Legend,
  PlotArea,
  parseList,
  toNumber,
  toText,
  toRows,
  Tooltip,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

// A bubble scatter: log or linear x, area-true bubbles, a least-squares fit
// with its 95% confidence band, a few named points and a tooltip for the
// nearest bubble. Click a group in the key to isolate it.

type BubbleScatterProps = {
  data?: unknown;
  width?: number;
  height?: number;
  title?: string;
  description?: string;
  notes?: string;
  source?: string;
  xLabel?: string;
  yLabel?: string;
  sizeLabel?: string;
  xPrefix?: string;
  yUnit?: string;
  logX?: boolean;
  showFit?: boolean;
  labels?: string;
};

type Point = {
  label: string;
  x: number;
  y: number;
  size: number;
  group: string;
};

/** Ordinary least squares on (t(x), y), with the confidence band of the fit. */
const fitWithBand = (
  points: Point[],
  transform: (value: number) => number,
  inverse: (value: number) => number,
  domain: [number, number]
) => {
  const n = points.length;
  if (n < 3) return [];
  const xs = points.map((point) => transform(point.x));
  const ys = points.map((point) => point.y);
  const meanX = d3.mean(xs)!;
  const meanY = d3.mean(ys)!;
  const sxx = d3.sum(xs, (value) => (value - meanX) ** 2);
  if (sxx === 0) return [];
  const slope =
    d3.sum(xs, (value, index) => (value - meanX) * (ys[index] - meanY)) / sxx;
  const intercept = meanY - slope * meanX;
  const residual = Math.sqrt(
    d3.sum(
      xs,
      (value, index) => (ys[index] - (intercept + slope * value)) ** 2
    ) /
      (n - 2)
  );
  const t = 1.96;
  const [low, high] = [transform(domain[0]), transform(domain[1])];
  return d3.range(0, 61).map((step) => {
    const tx = low + ((high - low) * step) / 60;
    const fitted = intercept + slope * tx;
    const margin = t * residual * Math.sqrt(1 / n + (tx - meanX) ** 2 / sxx);
    return {
      x: inverse(tx),
      y: fitted,
      y1: fitted - margin,
      y2: fitted + margin,
    };
  });
};

function BubbleScatter({
  data,
  width,
  height,
  title = "Richer countries tend to live longer, with diminishing returns",
  description = "Life expectancy at birth against GDP per person, 2023. Bubbles are sized by population.",
  notes = "GDP per person is adjusted for price differences between countries, in international dollars at 2021 prices. The line is a least-squares fit on log GDP with its 95% confidence band.",
  source = "World Bank, UN World Population Prospects (2024), via Our World in Data",
  xLabel = "GDP per person",
  yLabel = "Life expectancy",
  sizeLabel = "Population",
  xPrefix = "$",
  yUnit = " years",
  logX = true,
  showFit = true,
  labels = "China, India, United States, Nigeria, Japan, Qatar, Chad",
}: BubbleScatterProps) {
  const INK = useInk();
  const [hidden, setHidden] = React.useState<string[]>([]);
  const [hoverGroup, setHoverGroup] = React.useState<string | null>(null);

  const points = React.useMemo<Point[]>(
    () =>
      toRows(data)
        .map((row) => ({
          label: toText(row.label),
          x: toNumber(row.x),
          y: toNumber(row.y),
          size: toNumber(row.size),
          group: toText(row.group) || "All",
        }))
        .filter(
          (point) =>
            Number.isFinite(point.x) &&
            Number.isFinite(point.y) &&
            (!logX || point.x > 0)
        ),
    [data, logX]
  );
  const groups = React.useMemo(
    () => Array.from(new Set(points.map((point) => point.group))).sort(),
    [points]
  );
  const color = d3
    .scaleOrdinal<string, string>()
    .domain(groups)
    .range(INK.series);
  const named = new Set(parseList(labels));

  return (
    <Figure
      width={width}
      height={height}
      title={title}
      description={description}
      notes={notes}
      source={source}
      legend={
        groups.length > 1 ? (
          <Legend
            items={groups.map((group) => ({
              id: group,
              label: group,
              color: color(group),
              mark: "dot",
              active: !hidden.includes(group),
            }))}
            onToggle={(group) =>
              setHidden((current) => {
                // The first click isolates a group; further clicks add or remove.
                if (current.length === 0)
                  return groups.filter((other) => other !== group);
                const next = current.includes(group)
                  ? current.filter((other) => other !== group)
                  : [...current, group];
                return next.length === groups.length ? [] : next;
              })
            }
            onHover={setHoverGroup}
          />
        ) : null
      }
    >
      <PlotArea>
        {(size) => (
          <PlotFigure
            size={size}
            points={points}
            color={color}
            hidden={hidden}
            hoverGroup={hoverGroup}
            named={named}
            logX={logX}
            showFit={showFit}
            xLabel={xLabel}
            yLabel={yLabel}
            sizeLabel={sizeLabel}
            xPrefix={xPrefix}
            yUnit={yUnit}
          />
        )}
      </PlotArea>
    </Figure>
  );
}

function PlotFigure({
  size,
  points,
  color,
  hidden,
  hoverGroup,
  named,
  logX,
  showFit,
  xLabel,
  yLabel,
  sizeLabel,
  xPrefix,
  yUnit,
}: {
  size: { width: number; height: number };
  points: Point[];
  color: d3.ScaleOrdinal<string, string>;
  hidden: string[];
  hoverGroup: string | null;
  named: Set<string>;
  logX: boolean;
  showFit: boolean;
  xLabel: string;
  yLabel: string;
  sizeLabel: string;
  xPrefix: string;
  yUnit: string;
}) {
  const INK = useInk();
  const [tip, setTip] = React.useState<Point | null>(null);
  if (points.length === 0) return null;
  const margin = { top: 18, right: 16, bottom: 34, left: 40 };
  const innerWidth = Math.max(1, size.width - margin.left - margin.right);
  const innerHeight = Math.max(1, size.height - margin.top - margin.bottom);
  const visible = points.filter((point) => !hidden.includes(point.group));
  const muted = (point: Point) =>
    (hoverGroup && point.group !== hoverGroup) || hidden.includes(point.group);
  const xDomain = d3.extent(points, (point) => point.x) as [number, number];
  const x = (logX ? d3.scaleLog() : d3.scaleLinear()).domain(xDomain).range([0, innerWidth]);
  if (!logX) x.nice();
  const y = d3
    .scaleLinear()
    .domain(d3.extent(points, (point) => point.y) as [number, number])
    .nice(6)
    .range([innerHeight, 0]);
  const fit = showFit
    ? fitWithBand(
        visible,
        logX ? Math.log10 : (value) => value,
        logX ? (value) => 10 ** value : (value) => value,
        d3.extent(visible, (point) => point.x) as [number, number]
      )
    : [];
  const money = (value: number) => `${xPrefix}${d3.format(",.0f")(value)}`;
  const compact = (value: number) => `${xPrefix}${d3.format("~s")(value).replace("G", "bn")}`;
  const people = d3.format(".3~s");
  const hasSize = points.some((point) => Number.isFinite(point.size));
  const ordered = [...points].sort((a, b) => (b.size || 0) - (a.size || 0));
  // Radii are area-true, so labels can clear their bubble.
  const rMax = Math.max(12, Math.min(30, size.width / 30));
  const rScale = d3
    .scaleSqrt()
    .domain([0, d3.max(points, (point) => point.size) || 1])
    .range([0, rMax]);
  const radius = (point: Point) =>
    hasSize && Number.isFinite(point.size) ? Math.max(1.8, rScale(point.size)) : 4;
  const xTicks = logX
    ? (x.ticks() as number[]).filter((value) => String(value)[0] === "1" || String(value)[0] === "3")
    : (x.ticks(6) as number[]);
  const band = d3
    .area<{ x: number; y1: number; y2: number }>()
    .x((d) => x(d.x))
    .y0((d) => y(d.y1))
    .y1((d) => y(d.y2))
    .curve(d3.curveMonotoneX);
  const fitLine = d3
    .line<{ x: number; y: number }>()
    .x((d) => x(d.x))
    .y((d) => y(d.y))
    .curve(d3.curveMonotoneX);
  const nearest = (px: number, py: number) => {
    let best: Point | null = null;
    let distance = Infinity;
    for (const point of visible) {
      const d = Math.hypot(x(point.x) - px, y(point.y) - py) - radius(point);
      if (d < distance) {
        distance = d;
        best = point;
      }
    }
    return distance < 24 ? best : null;
  };
  return (
    <div style={{ position: "relative", width: size.width, height: size.height }}>
      <svg
        width={size.width}
        height={size.height}
        role='img'
        aria-label={`${yLabel} against ${xLabel}`}
        style={{ display: "block", overflow: "visible", fontFamily: INK.font }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setTip(nearest(event.clientX - box.left - margin.left, event.clientY - box.top - margin.top));
        }}
        onPointerLeave={() => setTip(null)}
      >
        <g transform={`translate(${margin.left},${margin.top})`}>
          {y.ticks(6).map((tick) => (
            <g key={`y-${tick}`} transform={`translate(0,${y(tick)})`}>
              <line x2={innerWidth} stroke={INK.grid} />
              <text x={-8} dy='0.32em' textAnchor='end' fontSize={11} fill={INK.muted}>
                {tick}
              </text>
            </g>
          ))}
          <text x={-margin.left} y={-6} fontSize={11} fill={INK.muted}>
            ↑ {yLabel}
          </text>
          {xTicks.map((tick) => (
            <text key={`x-${tick}`} x={x(tick)} y={innerHeight + 18} textAnchor='middle' fontSize={11} fill={INK.muted}>
              {compact(tick)}
            </text>
          ))}
          <text x={innerWidth} y={innerHeight + 30} textAnchor='end' fontSize={11} fill={INK.muted}>
            {xLabel} →
          </text>
          {fit.length ? (
            <>
              <path d={band(fit) ?? undefined} fill={INK.text} fillOpacity={0.07} />
              <path d={fitLine(fit) ?? undefined} fill='none' stroke={INK.muted} strokeWidth={1.5} strokeDasharray='5 3' />
            </>
          ) : null}
          {ordered.map((point, index) => (
            <circle
              key={`${point.label}-${index}`}
              cx={x(point.x)}
              cy={y(point.y)}
              r={radius(point)}
              fill={muted(point) ? INK.context : color(point.group)}
              fillOpacity={muted(point) ? 0.45 : 0.82}
              stroke={tip === point ? INK.text : INK.surface}
              strokeWidth={tip === point ? 1.5 : 0.8}
            />
          ))}
          {ordered
            .filter((point) => named.has(point.label) && !hidden.includes(point.group))
            .map((point) => {
              const nearRight = x(point.x) / innerWidth > 0.94;
              return (
                <text
                  key={`label-${point.label}`}
                  x={x(point.x)}
                  y={y(point.y) - radius(point) - 8}
                  textAnchor={nearRight ? "end" : "middle"}
                  fontSize={11.5}
                  fontWeight={600}
                  fill={INK.text}
                  style={INK.halo}
                >
                  {point.label}
                </text>
              );
            })}
        </g>
      </svg>
      {tip ? (
        <Tooltip
          x={margin.left + x(tip.x)}
          y={margin.top + y(tip.y)}
          bounds={size}
          title={tip.label}
          rows={[
            { label: xLabel, value: money(tip.x) },
            { label: yLabel, value: `${tip.y.toFixed(1)}${yUnit}` },
            ...(Number.isFinite(tip.size)
              ? [{ label: sizeLabel, value: people(tip.size).replace("G", "bn").replace("M", "m") }]
              : []),
          ]}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(BubbleScatter);
