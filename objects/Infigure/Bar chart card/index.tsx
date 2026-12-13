import React from "react";
import * as d3 from "d3";
import {
  NUMERIC,
  Tooltip,
  readText,
  toDate,
  toNumber,
  toRows,
  useInk,
  useSize,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";

// Two series by day, one at a time: a total for each in the header, and a
// click on a total brings its series forward while the other recedes.

type SwitchBarsProps = ChartProps & {
  title?: string;
  subtitle?: string;
  desktopLabel?: string;
  mobileLabel?: string;
  seriesKey?: "desktop" | "mobile";
  barColor?: string;
  radius?: number;
  tickEvery?: number;
};

type Day = { date: Date; desktop: number; mobile: number };
type Series = "desktop" | "mobile";

const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const longDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
const whole = new Intl.NumberFormat("en");

function SwitchBars({
  data,
  width,
  height,
  title = "Visitors",
  subtitle = "Showing total visitors for the last 3 months",
  desktopLabel = "Desktop",
  mobileLabel = "Mobile",
  seriesKey = "desktop",
  barColor = "",
  radius = 5,
  tickEvery = 5,
}: SwitchBarsProps) {
  const INK = useInk();
  const bar = barColor || INK.accent;
  const [active, setActive] = React.useState<Series>(seriesKey === "mobile" ? "mobile" : "desktop");
  React.useEffect(() => setActive(seriesKey === "mobile" ? "mobile" : "desktop"), [seriesKey]);
  const [hover, setHover] = React.useState<number | null>(null);
  const [chartRef, size] = useSize<HTMLDivElement>();
  const days = React.useMemo<Day[]>(
    () =>
      toRows(data)
        .map((row) => ({
          date: toDate(row.date ?? row.day ?? row.label),
          desktop: Math.max(0, toNumber(row.desktop ?? row.value)),
          mobile: Math.max(0, toNumber(row.mobile ?? row.secondary)),
        }))
        .filter((day) => !Number.isNaN(day.date.getTime()) && Number.isFinite(day.desktop) && Number.isFinite(day.mobile))
        .sort((a, b) => a.date.getTime() - b.date.getTime()),
    [data]
  );
  const totals: Record<Series, number> = {
    desktop: d3.sum(days, (day) => day.desktop),
    mobile: d3.sum(days, (day) => day.mobile),
  };
  const labels: Record<Series, string> = { desktop: readText(desktopLabel, "Desktop"), mobile: readText(mobileLabel, "Mobile") };

  const margin = { top: 12, right: 8, bottom: 24, left: 8 };
  const innerWidth = Math.max(1, size.width - margin.left - margin.right);
  const innerHeight = Math.max(1, size.height - margin.top - margin.bottom);
  const x = d3
    .scaleBand<number>()
    .domain(days.map((_, index) => index))
    .range([0, innerWidth])
    .paddingInner(0.12);
  const sub = d3.scaleBand<Series>().domain(["desktop", "mobile"]).range([0, x.bandwidth()]).padding(0.08);
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(days, (day) => Math.max(day.desktop, day.mobile)) ?? 1])
    .nice(4)
    .range([innerHeight, 0]);
  const every = Math.max(1, Math.round(tickEvery));
  const day = hover == null ? null : days[hover];

  return (
    <section
      style={{
        width: width ?? "100%",
        height: height ?? "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        fontFamily: INK.font,
        color: INK.text,
      }}
    >
      <header style={{ display: "flex", alignItems: "stretch", borderBottom: `1px solid ${INK.grid}` }}>
        <div style={{ flex: "1 1 auto", padding: "16px 20px", minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{title}</div>
          {subtitle ? <div style={{ marginTop: 4, fontSize: 13, color: INK.muted }}>{subtitle}</div> : null}
        </div>
        {(["desktop", "mobile"] as const).map((series) => (
          <button
            key={series}
            type='button'
            aria-pressed={active === series}
            onClick={() => setActive(series)}
            style={{
              border: 0,
              borderLeft: `1px solid ${INK.grid}`,
              padding: "12px 20px",
              background: active === series ? INK.wash : "transparent",
              font: "inherit",
              color: INK.text,
              textAlign: "left",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: 12, color: INK.muted }}>{labels[series]}</div>
            <div style={{ ...NUMERIC, marginTop: 2, fontSize: 22, fontWeight: 650 }}>{whole.format(totals[series])}</div>
          </button>
        ))}
      </header>
      <div ref={chartRef} style={{ position: "relative", flex: "1 1 auto", minHeight: 0, margin: "12px 12px 8px" }}>
        {days.length === 0 ? (
          <div style={{ display: "grid", placeItems: "center", height: "100%", color: INK.muted, fontSize: 13 }}>
            Connect rows with a date and two series.
          </div>
        ) : size.width > 0 && size.height > 0 ? (
          <>
            <svg width={size.width} height={size.height} role='img' aria-label={`${labels[active]} by day`} style={{ display: "block" }}>
              <g transform={`translate(${margin.left},${margin.top})`}>
                {y.ticks(4).map((tick) => (
                  <line key={tick} x2={innerWidth} y1={y(tick)} y2={y(tick)} stroke={INK.grid} />
                ))}
                {days.map((entry, index) => (
                  <g
                    key={index}
                    transform={`translate(${x(index) ?? 0},0)`}
                    onPointerEnter={() => setHover(index)}
                    onPointerLeave={() => setHover(null)}
                  >
                    <rect x={0} y={0} width={x.bandwidth()} height={innerHeight} fill={hover === index ? INK.wash : "transparent"} />
                    {(["desktop", "mobile"] as const).map((series) => {
                      const top = y(entry[series]);
                      const barWidth = Math.min(18, sub.bandwidth());
                      return (
                        <rect
                          key={series}
                          x={(sub(series) ?? 0) + (sub.bandwidth() - barWidth) / 2}
                          y={top}
                          width={barWidth}
                          height={Math.max(0, innerHeight - top)}
                          rx={Math.min(radius, barWidth / 2)}
                          fill={series === active ? bar : INK.context}
                          opacity={series === active ? 1 : 0.5}
                        />
                      );
                    })}
                    {index % every === 0 ? (
                      <text x={x.bandwidth() / 2} y={innerHeight + 16} textAnchor='middle' fontSize={11} fill={INK.muted}>
                        {shortDate.format(entry.date)}
                      </text>
                    ) : null}
                  </g>
                ))}
              </g>
            </svg>
            {day && hover != null ? (
              <Tooltip
                x={margin.left + (x(hover) ?? 0) + x.bandwidth() / 2}
                y={margin.top + y(Math.max(day.desktop, day.mobile))}
                bounds={size}
                title={longDate.format(day.date)}
                rows={(["desktop", "mobile"] as const).map((series) => ({
                  label: labels[series],
                  value: whole.format(day[series]),
                  color: series === active ? bar : INK.context,
                  mark: "square" as const,
                  strong: series === active,
                }))}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}

export default withChartTheme(SwitchBars);
