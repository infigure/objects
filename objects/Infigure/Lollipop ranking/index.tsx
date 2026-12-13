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

type LollipopRankingProps = {
  data?: unknown;
  width: number;
  height: number;
  fontFamily?: string;
  color?: string;
  padding?: number;
};

function LollipopRanking({ data, width, height, fontFamily: fontFamilyParam, color, padding = 12 }: LollipopRankingProps) {
  const INK = useInk();
  const rows = toRows(data).map((row, index) => ({ category: toText(row.category ?? row.label) || `Item ${index + 1}`, value: toNumber(row.value) })).filter((row) => Number.isFinite(row.value)).sort((a, b) => b.value - a.value).slice(0, 12);
  const ink = { text: INK.text, muted: INK.muted, grid: INK.muted, accent: INK.accent };
  const fontFamily = fontFamilyParam === "geist-sans" || fontFamilyParam === "figtree" || !fontFamilyParam ? INK.font : fontFamilyParam;
  const chartWidth = Math.max(320, Number(width) || 640);
  const chartHeight = Math.max(180, Number(height) || 300);
  const [hover, setHover] = React.useState<number | null>(null);
  if (!rows.length) return <div style={{ width: chartWidth, height: chartHeight, display: "grid", placeItems: "center", color: ink.muted, fontFamily }}>Connect category and value rows to render this visual.</div>;
  return <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: Math.max(8, padding), fontFamily }}>
    <PlotArea onPointerLeave={() => setHover(null)}>
      {({ width: innerWidth, height: innerHeight }) => {
        const left = Math.min(190, innerWidth * 0.38);
        const rowHeight = innerHeight / rows.length;
        const x = d3.scaleLinear().domain([0, Math.max(1, d3.max(rows, (row) => row.value) ?? 1)]).range([0, Math.max(1, innerWidth - left - 54)]);
        const active = hover == null ? null : rows[hover];
        return <div style={{ position: "relative", width: innerWidth, height: innerHeight }}>
          <svg width={innerWidth} height={innerHeight} role='img' aria-label='Lollipop ranking'>
            {rows.map((row, index) => { const y = index * rowHeight + rowHeight / 2; const focused = hover === index; return <g key={`${row.category}-${index}`} opacity={hover == null || focused ? 1 : 0.4}>
              <text x={left - 10} y={y + 4} textAnchor='end' fill={ink.text} fontSize={12}>{row.category}</text>
              <line x1={left} x2={left + x(row.value)} y1={y} y2={y} stroke={ink.grid} strokeOpacity={0.5} strokeWidth={2} />
              <circle cx={left + x(row.value)} cy={y} r={7} fill={color || ink.accent} tabIndex={0} role='img' aria-label={`${row.category}: ${row.value}`} onPointerEnter={() => setHover(index)} onFocus={() => setHover(index)} onBlur={() => setHover(null)} />
              <text x={left + x(row.value) + 12} y={y + 4} fill={ink.text} fontSize={12} style={{ fontVariantNumeric: "tabular-nums" }}>{d3.format(",.0f")(row.value)}</text>
            </g>; })}
          </svg>
          {active ? <Tooltip x={left + x(active.value)} y={(hover ?? 0) * rowHeight + rowHeight / 2} bounds={{ width: innerWidth, height: innerHeight }} title={active.category} rows={[{ label: "Value", value: d3.format(",.2f")(active.value), color: color || ink.accent, mark: "dot", strong: true }, { label: "Rank", value: `${(hover ?? 0) + 1} of ${rows.length}` }]} /> : null}
        </div>;
      }}
    </PlotArea>
  </div>;
}

export default withChartTheme(LollipopRanking);
