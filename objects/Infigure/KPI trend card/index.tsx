import React from "react";
import * as d3 from "d3";
import {
  Mark,
  Segmented,
  Tooltip,
  toDate,
  toNumber,
  toRows,
  useInk,
  useSize,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { ChangeLine, KpiValue } from "../Chart primitives/parts/kpi";

// A KPI with its trend: the figure for the chosen range, the change against
// the range before it, and both periods on one axis so the comparison is
// visible, not just stated.

type KpiTrendProps = ChartProps & {
  label?: string;
  unit?: string;
  aggregate?: "sum" | "average" | "latest";
  range?: "7" | "30" | "90";
  accent?: string;
  higherIsBetter?: boolean;
};

type Point = { date: Date; value: number };

const RANGES = [
  { value: "7" as const, label: "7 days" },
  { value: "30" as const, label: "30 days" },
  { value: "90" as const, label: "90 days" },
];

const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const longDate = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });

function KpiTrend({
  data,
  width,
  height,
  label = "Sessions",
  unit = "",
  aggregate = "sum",
  range: initialRange = "30",
  accent = "",
  higherIsBetter = true,
}: KpiTrendProps) {
  const INK = useInk();
  const color = accent || INK.accent;
  const [range, setRange] = React.useState(initialRange);
  React.useEffect(() => setRange(initialRange), [initialRange]);
  const [chartRef, chartSize] = useSize<HTMLDivElement>();
  const [hover, setHover] = React.useState<number | null>(null);
  const gradientId = React.useId().replace(/:/g, "");

  const points = React.useMemo<Point[]>(
    () =>
      toRows(data)
        .map((row) => ({ date: toDate(row.date), value: toNumber(row.value) }))
        .filter((point) => !Number.isNaN(point.date.getTime()) && Number.isFinite(point.value))
        .sort((a, b) => a.date.getTime() - b.date.getTime()),
    [data]
  );

  const days = Number(range);
  const current = points.slice(-days);
  const previous = points.slice(-days * 2, -days);
  const paired = previous.length === current.length;
  const summarise = (window: Point[]) =>
    window.length === 0
      ? NaN
      : aggregate === "latest"
        ? window[window.length - 1].value
        : aggregate === "average"
          ? d3.mean(window, (point) => point.value) ?? NaN
          : d3.sum(window, (point) => point.value);
  const total = summarise(current);
  const before = summarise(previous);
  const change = Number.isFinite(before) && before !== 0 ? (total / before - 1) * 100 : NaN;

  const margin = { top: 6, right: 4, bottom: 22, left: 40 };
  const innerWidth = Math.max(1, chartSize.width - margin.left - margin.right);
  const innerHeight = Math.max(1, chartSize.height - margin.top - margin.bottom);
  const x = d3
    .scaleTime()
    .domain(d3.extent(current, (point) => point.date) as [Date, Date])
    .range([0, innerWidth]);
  const values = [...current.map((point) => point.value), ...(paired ? previous.map((point) => point.value) : [])];
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(values) ?? 1])
    .nice(4)
    .range([innerHeight, 0]);
  const area = d3
    .area<Point>()
    .x((point) => x(point.date))
    .y0(innerHeight)
    .y1((point) => y(point.value))
    .curve(d3.curveMonotoneX);
  const line = d3
    .line<Point>()
    .x((point) => x(point.date))
    .y((point) => y(point.value))
    .curve(d3.curveMonotoneX);
  const previousLine = d3
    .line<Point>()
    .x((_, index) => x(current[index].date))
    .y((point) => y(point.value))
    .curve(d3.curveMonotoneX);
  const xTicks = x.ticks(Math.max(2, Math.floor(innerWidth / 72)));
  const active = hover == null ? null : current[hover];

  return (
    <section
      style={{
        width: width ?? "100%",
        height: height ?? "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        padding: 20,
        fontFamily: INK.font,
        color: INK.text,
      }}
    >
      <header style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: 13, color: INK.muted, fontWeight: 500 }}>{label}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
            <KpiValue value={Number.isFinite(total) ? whole.format(total) : "–"} format='text' suffix={unit} size={30} />
            <ChangeLine change={change} higherIsBetter={higherIsBetter} label={`vs previous ${days} days`} />
          </div>
        </div>
        <Segmented label='Range' value={range} onChange={setRange} options={RANGES} />
      </header>
      <div ref={chartRef} style={{ position: "relative", flex: "1 1 auto", minHeight: 0, marginTop: 16 }}>
        {chartSize.width > 0 && chartSize.height > 0 && current.length > 1 ? (
          <>
            <svg
              width={chartSize.width}
              height={chartSize.height}
              role='img'
              aria-label={`${label}, last ${days} days`}
              style={{ display: "block", overflow: "visible" }}
              onPointerMove={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                const at = x.invert(event.clientX - box.left - margin.left).getTime();
                const index = d3.bisector((point: Point) => point.date.getTime()).center(current, at);
                setHover(index);
              }}
              onPointerLeave={() => setHover(null)}
            >
              <defs>
                <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='0%' stopColor={color} stopOpacity={0.24} />
                  <stop offset='100%' stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <g transform={`translate(${margin.left},${margin.top})`}>
                {y.ticks(4).map((tick) => (
                  <g key={tick} transform={`translate(0,${y(tick)})`}>
                    <line x2={innerWidth} stroke={INK.grid} />
                    <text x={-8} dy='0.32em' textAnchor='end' fontSize={11} fill={INK.faint}>
                      {compact.format(tick)}
                    </text>
                  </g>
                ))}
                {xTicks.map((tick) => (
                  <text key={tick.getTime()} x={x(tick)} y={innerHeight + 16} textAnchor='middle' fontSize={11} fill={INK.faint}>
                    {shortDate.format(tick)}
                  </text>
                ))}
                {paired ? (
                  <path d={previousLine(previous) ?? undefined} fill='none' stroke={INK.faint} strokeWidth={1.25} strokeDasharray='4 4' />
                ) : null}
                <path d={area(current) ?? undefined} fill={`url(#${gradientId})`} />
                <path d={line(current) ?? undefined} fill='none' stroke={color} strokeWidth={2} />
                {active ? (
                  <>
                    <line x1={x(active.date)} x2={x(active.date)} y1={0} y2={innerHeight} stroke={INK.rule} />
                    <circle cx={x(active.date)} cy={y(active.value)} r={4} fill={color} stroke={INK.surface} strokeWidth={2} />
                  </>
                ) : null}
              </g>
            </svg>
            {active && hover != null ? (
              <Tooltip
                x={margin.left + x(active.date)}
                y={margin.top + y(active.value)}
                bounds={chartSize}
                title={longDate.format(active.date)}
                rows={[
                  { label, value: `${whole.format(active.value)}${unit}`, color, mark: "line" },
                  ...(paired && previous[hover]
                    ? [
                        {
                          label: shortDate.format(previous[hover].date),
                          value: `${whole.format(previous[hover].value)}${unit}`,
                          color: INK.faint,
                          mark: "line" as const,
                        },
                      ]
                    : []),
                ]}
              />
            ) : null}
          </>
        ) : null}
      </div>
      <footer style={{ display: "flex", gap: 16, marginTop: 10, fontSize: 12, color: INK.muted }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Mark color={color} kind='line' /> Last {days} days
        </span>
        {paired ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 12, borderTop: `1.5px dashed ${INK.faint}` }} /> Previous {days} days
          </span>
        ) : null}
      </footer>
    </section>
  );
}

export default withChartTheme(KpiTrend);
