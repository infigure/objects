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

// Change between two periods as arrows: where each row started, where it
// ended, and which way it went. The periods and the sort are settings; when
// they change, the rows move to their new places.

type ArrowPlotProps = {
  data?: unknown;
  width?: number;
  height?: number;
  unit?: string;
  from?: number;
  to?: number;
  sort?: SortKey;
  rise?: string;
  fall?: string;
};

type SortKey = "end" | "change";

function ArrowPlot({
  data,
  width,
  height,
  unit = " t",
  from = 2000,
  to = 2024,
  sort = "end",
  rise = "#d9622b",
  fall = "#2f7fb5",
}: ArrowPlotProps) {
  const INK = useInk();
  const series = React.useMemo(() => {
    const grouped = d3.group(
      toRows(data)
        .map((row) => ({
          label: toText(row.label),
          x: toNumber(row.x),
          y: toNumber(row.y),
        }))
        .filter(
          (row) => row.label && Number.isFinite(row.x) && Number.isFinite(row.y)
        ),
      (row) => row.label
    );
    return Array.from(grouped, ([label, rows]) => ({
      label,
      values: new Map(rows.map((row) => [row.x, row.y])),
    }));
  }, [data]);
  const periods = React.useMemo(
    () =>
      Array.from(
        new Set(series.flatMap((entry) => [...entry.values.keys()]))
      ).sort((a, b) => a - b),
    [series]
  );
  const clampPeriod = (value: number, fallback: number) =>
    periods.includes(value) ? value : fallback;
  const [hover, setHover] = React.useState<string | null>(null);

  const start = clampPeriod(from, periods[0]);
  const end = clampPeriod(to, periods[periods.length - 1]);
  const rows = series
    .map((entry) => ({
      label: entry.label,
      a: entry.values.get(start),
      b: entry.values.get(end),
    }))
    .filter(
      (row): row is { label: string; a: number; b: number } =>
        Number.isFinite(row.a) && Number.isFinite(row.b)
    )
    .sort((left, right) =>
      sort === "end" ? right.b - left.b : right.b - right.a - (left.b - left.a)
    );
  const number = d3.format(",.1f");

  // The key explains this chart's own marks, so it is part of the chart.
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: width ?? "100%",
        height: height ?? "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 18,
          fontSize: 12.5,
          color: INK.muted,
          alignItems: "center",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <svg width='26' height='10' aria-hidden>
            <circle
              cx='4'
              cy='5'
              r='3.5'
              fill={INK.surface}
              stroke={INK.muted}
              strokeWidth='1.5'
            />
            <line
              x1='8'
              x2='19'
              y1='5'
              y2='5'
              stroke={INK.muted}
              strokeWidth='1.5'
            />
            <path d='M18,1.5 L23,5 L18,8.5 Z' fill={INK.muted} />
          </svg>
          <span style={NUMERIC}>
            {start} to {end}
          </span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{ width: 10, height: 3, borderRadius: 2, background: fall }}
          />{" "}
          Fell
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{ width: 10, height: 3, borderRadius: 2, background: rise }}
          />{" "}
          Rose
        </span>
      </div>
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setHover(null)}>
          {({ width: w, height: h }) => {
            if (rows.length === 0) return null;
            const labelWidth = Math.min(
              w * 0.32,
              12 +
                Math.max(
                  ...rows.map((row) => measureText(row.label, 12.5, 500))
                )
            );
            const margin = { top: 4, right: 44, bottom: 24, left: labelWidth };
            const innerWidth = Math.max(1, w - margin.left - margin.right);
            const innerHeight = Math.max(1, h - margin.top - margin.bottom);
            const x = d3
              .scaleLinear()
              .domain([0, d3.max(rows, (row) => Math.max(row.a, row.b)) ?? 1])
              .nice()
              .range([0, innerWidth]);
            const step = innerHeight / rows.length;
            const ticks = x.ticks(Math.max(2, Math.floor(innerWidth / 80)));
            const active = rows.find((row) => row.label === hover) ?? null;
            const activeIndex = active ? rows.indexOf(active) : -1;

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
                        <line
                          y1={0}
                          y2={innerHeight}
                          stroke={tick === 0 ? INK.rule : INK.grid}
                        />
                        <text
                          y={innerHeight + 16}
                          textAnchor={edgeAnchor(x(tick), innerWidth, 10)}
                          fontSize={11}
                          fill={INK.faint}
                          style={NUMERIC}
                        >
                          {tick === ticks[ticks.length - 1]
                            ? `${tick}${unit}`
                            : tick}
                        </text>
                      </g>
                    ))}
                    {rows.map((row, index) => {
                      const up = row.b > row.a;
                      const color =
                        Math.abs(row.b - row.a) < 1e-9
                          ? INK.muted
                          : up
                            ? rise
                            : fall;
                      const xa = x(row.a);
                      const xb = x(row.b);
                      const direction = up ? 1 : -1;
                      const long = Math.abs(xb - xa) > 9;
                      const dimmed = hover !== null && hover !== row.label;
                      const cy = step * index + step / 2;
                      return (
                        <g
                          key={row.label}
                          style={{
                            transform: `translateY(${cy}px)`,
                            transition:
                              "transform 450ms cubic-bezier(.2,.7,.2,1)",
                          }}
                          opacity={dimmed ? 0.35 : 1}
                          onPointerEnter={() => setHover(row.label)}
                        >
                          <rect
                            x={-margin.left}
                            y={-step / 2}
                            width={w}
                            height={step}
                            fill='transparent'
                          />
                          <text
                            x={-12}
                            dy='0.35em'
                            textAnchor='end'
                            fontSize={12.5}
                            fontWeight={500}
                            fill={INK.text}
                          >
                            {row.label}
                          </text>
                          <line
                            x1={0}
                            x2={innerWidth}
                            stroke={INK.wash}
                            strokeWidth={1}
                          />
                          {long ? (
                            <line
                              x1={xa}
                              x2={xb - direction * 6}
                              stroke={color}
                              strokeWidth={2.25}
                              strokeLinecap='round'
                            />
                          ) : null}
                          <circle
                            cx={xa}
                            r={3.5}
                            fill={INK.surface}
                            stroke={color}
                            strokeWidth={1.5}
                          />
                          {long ? (
                            <path
                              d={`M${xb},0 L${xb - direction * 8},-4.5 L${xb - direction * 8},4.5 Z`}
                              fill={color}
                            />
                          ) : (
                            <circle cx={xb} r={3.5} fill={color} />
                          )}
                          <text
                            x={xb + direction * 9}
                            dy='0.35em'
                            textAnchor={up ? "start" : "end"}
                            fontSize={11.5}
                            fontWeight={600}
                            fill={color}
                            style={NUMERIC}
                          >
                            {number(row.b)}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
                {active ? (
                  <Tooltip
                    x={margin.left + x(Math.max(active.a, active.b)) + 30}
                    y={margin.top + step * activeIndex + step / 2}
                    bounds={{ width: w, height: h }}
                    title={active.label}
                    rows={[
                      {
                        label: String(start),
                        value: `${number(active.a)}${unit}`,
                      },
                      {
                        label: String(end),
                        value: `${number(active.b)}${unit}`,
                      },
                      {
                        label: "Change",
                        value: `${active.b >= active.a ? "+" : "−"}${d3.format(".0%")(Math.abs(active.b / active.a - 1))}`,
                        color: active.b >= active.a ? rise : fall,
                        mark: "line",
                        strong: true,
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

export default withChartTheme(ArrowPlot);
