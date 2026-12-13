"use client";

import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type HighlightedTimeBarsProps = {
  data?: unknown;
  width: number;
  height: number;
  baseColor?: string;
  highlightColor?: string;
  fontFamily?: string;
  padding?: number;
};

function HighlightedTimeBars({ data, width, height, baseColor, highlightColor, fontFamily: fontFamilyParam, padding = 12 }: HighlightedTimeBarsProps) {
  const INK = useInk();
  const rows = toRows(data).map((row) => ({
    year: toText(row.year),
    value: toNumber(row.value),
    highlight: row.highlight === true || String(row.highlight).toLowerCase() === "true",
  })).filter((row) => row.year && Number.isFinite(row.value));
  const ink = {
    text: INK.text,
    muted: INK.muted,
    grid: INK.muted,
    accent: INK.accent,
    base: INK.secondary,
  };
  const fontFamily = fontFamilyParam === "geist-sans" || fontFamilyParam === "figtree" || !fontFamilyParam ? INK.font : fontFamilyParam;
  const chartWidth = Math.max(360, Number(width) || 760);
  const chartHeight = Math.max(220, Number(height) || 300);
  const [hover, setHover] = React.useState<number | null>(null);
  if (!rows.length) return <div style={{ width: chartWidth, height: chartHeight, display: "grid", placeItems: "center", color: ink.muted, fontFamily }}>Connect year and value rows to render this visual.</div>;
  return (
    <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: Math.max(8, padding), fontFamily }}>
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: innerWidth, height: innerHeight }) => {
          const left = 34;
          const bottom = 34;
          const x = d3.scaleBand<string>().domain(rows.map((row) => row.year)).range([left, innerWidth]).padding(0.08);
          const max = Math.max(1, d3.max(rows, (row) => row.value) ?? 1);
          const y = d3.scaleLinear().domain([0, max * 1.28]).nice(4).range([innerHeight - bottom, 0]);
          const active = hover == null ? null : rows[hover];
          return <div style={{ position: "relative", width: innerWidth, height: innerHeight }}>
            <svg width={innerWidth} height={innerHeight} role='img' aria-label='Highlighted bars over time'>
              {y.ticks(4).map((tick) => <line key={tick} x1={left} x2={innerWidth} y1={y(tick)} y2={y(tick)} stroke={ink.grid} strokeOpacity={0.24} />)}
              <line x1={left} x2={innerWidth} y1={innerHeight - bottom} y2={innerHeight - bottom} stroke={ink.text} strokeOpacity={0.55} />
              {rows.map((row, index) => {
                const xPosition = x(row.year) ?? left;
                const focused = hover === index;
                const fill = row.highlight ? highlightColor || ink.accent : baseColor || ink.base;
                return <g key={`${row.year}-${index}`} opacity={hover == null || focused ? 1 : 0.38}>
                  <rect x={xPosition} y={y(row.value)} width={x.bandwidth()} height={Math.max(0, innerHeight - bottom - y(row.value))} fill={fill} tabIndex={0} role='img' aria-label={`${row.year}: ${row.value}`} onPointerEnter={() => setHover(index)} onFocus={() => setHover(index)} onBlur={() => setHover(null)} />
                  {row.highlight ? <text x={xPosition + x.bandwidth() / 2} y={y(row.value) - 8} textAnchor='middle' fill={ink.text} fontSize={12} fontWeight={700}>{d3.format(".1f")(row.value)}%</text> : null}
                  {index % 5 === 0 || index === rows.length - 1 ? <text x={xPosition + x.bandwidth() / 2} y={innerHeight - 10} textAnchor='middle' fill={ink.muted} fontSize={11}>{row.year}</text> : null}
                </g>;
              })}
            </svg>
            {active ? <Tooltip x={(x(active.year) ?? left) + x.bandwidth() / 2} y={y(active.value)} bounds={{ width: innerWidth, height: innerHeight }} title={active.year} rows={[{ label: "Value", value: d3.format(",.2f")(active.value), color: active.highlight ? highlightColor || ink.accent : baseColor || ink.base, mark: "square", strong: active.highlight }]} /> : null}
          </div>;
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(HighlightedTimeBars);
