import React from "react";
import * as d3 from "d3";
import {
  readText,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { ChangeLine, KpiValue, type ChangeFormat, type ValueFormat } from "../Chart primitives/parts/kpi";
import { useSize } from "../Chart primitives/parts/figure";

// One figure, with its label, its change and its trend. Bind a metric or a
// one-row table for a figure; bind a series (one row per period) and the
// figure is its last value, its change the move from first to last, and the
// series its trend line.

type KpiProps = ChartProps & {
  label?: string;
  format?: ValueFormat;
  prefix?: string;
  suffix?: string;
  /** Which row of a series is the figure. */
  aggregate?: "first" | "last" | "sum" | "mean";
  changeFormat?: ChangeFormat;
  changeLabel?: string;
  higherIsBetter?: boolean;
  trend?: "none" | "line" | "area";
  align?: "start" | "center";
  valueSize?: number;
  labelSize?: number;
  padding?: number;
  accent?: string;
};

function Trend({ values, kind, color }: { values: number[]; kind: "line" | "area"; color: string }) {
  const ink = useInk();
  const [ref, size] = useSize<HTMLDivElement>();
  const { width, height } = size;
  const x = d3.scaleLinear().domain([0, Math.max(1, values.length - 1)]).range([2, Math.max(2, width - 2)]);
  const [low = 0, high = 1] = d3.extent(values);
  const y = d3.scaleLinear().domain([low, high === low ? low + 1 : high]).range([Math.max(2, height - 3), 3]);
  const line = d3.line<number>().x((_, index) => x(index)).y((value) => y(value)).curve(d3.curveMonotoneX)(values);
  const area = d3.area<number>().x((_, index) => x(index)).y0(height).y1((value) => y(value)).curve(d3.curveMonotoneX)(values);
  return (
    <div ref={ref} style={{ flex: "1 1 auto", minHeight: 28, position: "relative" }}>
      {width > 0 && height > 0 ? (
        <svg width={width} height={height} role='img' aria-label='Trend' style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {kind === "area" ? <path d={area ?? undefined} fill={color} fillOpacity={0.16} /> : null}
          <path d={line ?? undefined} fill='none' stroke={color} strokeWidth={2} strokeLinecap='round' strokeLinejoin='round' />
          <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={3} fill={color} stroke={ink.surface} strokeWidth={1.5} />
        </svg>
      ) : null}
    </div>
  );
}

function Kpi({
  data,
  label = "",
  format = "number",
  prefix = "",
  suffix = "",
  aggregate = "first",
  changeFormat = "percent-points",
  changeLabel = "",
  higherIsBetter = true,
  trend = "line",
  align = "start",
  valueSize = 34,
  labelSize = 13,
  padding = 16,
  accent = "",
}: KpiProps) {
  const ink = useInk();
  const rows = toRows(data);
  const first = rows[0] ?? {};
  const series = rows.map((row) => toNumber(row.trend ?? row.value)).filter(Number.isFinite);
  const values = rows.map((row) => toNumber(row.value)).filter(Number.isFinite);
  const figure =
    aggregate === "last"
      ? rows[rows.length - 1]?.value
      : aggregate === "sum"
        ? d3.sum(values)
        : aggregate === "mean"
          ? d3.mean(values)
          : first.value;
  const bound = toNumber(first.delta ?? first.change);
  const change = Number.isFinite(bound)
    ? bound
    : series.length > 1 && series[0] !== 0
      ? changeFormat === "number"
        ? series[series.length - 1] - series[0]
        : changeFormat === "ratio"
          ? (series[series.length - 1] - series[0]) / Math.abs(series[0])
          : ((series[series.length - 1] - series[0]) / Math.abs(series[0])) * 100
      : NaN;
  const name = label || readText(first.label ?? first.eyebrow ?? first.name, "");
  const caption = readText(first.caption ?? first.detail, "");
  const badge = readText(first.badge, "");
  const color = accent || ink.accent;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        padding: Math.max(0, padding),
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "stretch",
        textAlign: align === "center" ? "center" : "left",
        gap: 6,
        fontFamily: ink.font,
        color: ink.text,
        overflow: "hidden",
      }}
    >
      {name || badge ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: align === "center" ? "center" : "space-between", gap: 8 }}>
          {name ? <span style={{ fontSize: labelSize, lineHeight: 1.3, color: ink.muted }}>{name}</span> : null}
          {badge ? (
            <span style={{ fontSize: 11, fontWeight: 600, lineHeight: "18px", padding: "0 7px", borderRadius: 999, background: ink.accentSoft, color: ink.text }}>
              {badge}
            </span>
          ) : null}
        </div>
      ) : null}
      <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 10, justifyContent: align === "center" ? "center" : "flex-start" }}>
        <KpiValue value={figure} format={format} prefix={prefix} suffix={suffix} size={valueSize} />
        <ChangeLine change={change} format={changeFormat} higherIsBetter={higherIsBetter} label={changeLabel} />
      </div>
      {caption ? <div style={{ fontSize: 12.5, lineHeight: 1.45, color: ink.muted }}>{caption}</div> : null}
      {trend !== "none" && series.length > 1 ? <Trend values={series} kind={trend} color={color} /> : null}
    </div>
  );
}

export default withChartTheme(Kpi);
