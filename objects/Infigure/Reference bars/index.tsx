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

type ReferenceBarsProps = {
  data?: unknown;
  width: number;
  height: number;
  barColor?: string;
  targetColor?: string;
  fontFamily?: string;
  padding?: number;
};

function ReferenceBars({ data, width, height, barColor, targetColor, fontFamily: fontFamilyParam, padding = 12 }: ReferenceBarsProps) {
  const INK = useInk();
  const rows = toRows(data).map((row, index) => ({ category: toText(row.category ?? row.label) || `Item ${index + 1}`, actual: toNumber(row.actual), target: toNumber(row.target) })).filter((row) => Number.isFinite(row.actual) && Number.isFinite(row.target));
  const ink = { text: INK.text, muted: INK.muted, accent: INK.accent };
  const fontFamily = fontFamilyParam === "geist-sans" || fontFamilyParam === "figtree" || !fontFamilyParam ? INK.font : fontFamilyParam;
  const chartWidth = Math.max(320, Number(width) || 640);
  const chartHeight = Math.max(180, Number(height) || 300);
  const [hover, setHover] = React.useState<number | null>(null);
  if (!rows.length) return <div style={{ width: chartWidth, height: chartHeight, display: "grid", placeItems: "center", color: ink.muted, fontFamily }}>Connect category, actual, and target rows.</div>;
  return <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: Math.max(8, padding), fontFamily }}>
    <PlotArea onPointerLeave={() => setHover(null)}>
      {({ width: innerWidth, height: innerHeight }) => {
        const left = Math.min(190, Math.max(100, innerWidth * 0.28));
        const rowHeight = innerHeight / rows.length;
        const barHeight = Math.max(10, rowHeight * 0.56);
        const max = Math.max(1, d3.max(rows, (row) => Math.max(row.actual, row.target)) ?? 1);
        const x = d3.scaleLinear().domain([0, max]).range([0, Math.max(1, innerWidth - left)]);
        const active = hover == null ? null : rows[hover];
        return <div style={{ position: "relative", width: innerWidth, height: innerHeight }}>
          <svg width={innerWidth} height={innerHeight} role='img' aria-label='Actual against target bars'>
            {rows.map((row, index) => { const y = index * rowHeight + (rowHeight - barHeight) / 2; const focused = hover === index; return <g key={`${row.category}-${index}`} opacity={hover == null || focused ? 1 : 0.42}>
              <text x={left - 10} y={y + barHeight / 2 + 4} textAnchor='end' fill={ink.text} fontSize={12}>{row.category}</text>
              <line x1={left + x(row.target)} x2={left + x(row.target)} y1={y - 5} y2={y + barHeight + 5} stroke={targetColor || ink.text} strokeWidth={3} />
              <rect x={left} y={y} width={Math.max(1, x(row.actual))} height={barHeight} rx={barHeight / 2} fill={barColor || ink.accent} tabIndex={0} role='img' aria-label={`${row.category}: actual ${row.actual}, target ${row.target}`} onPointerEnter={() => setHover(index)} onFocus={() => setHover(index)} onBlur={() => setHover(null)} />
            </g>; })}
          </svg>
          {active ? <Tooltip x={left + x(active.actual)} y={(hover ?? 0) * rowHeight + rowHeight / 2} bounds={{ width: innerWidth, height: innerHeight }} title={active.category} rows={[{ label: "Actual", value: d3.format(",.1f")(active.actual), color: barColor || ink.accent, mark: "square", strong: true }, { label: "Target", value: d3.format(",.1f")(active.target), color: targetColor || ink.text, mark: "line" }]} /> : null}
        </div>;
      }}
    </PlotArea>
  </div>;
}

export default withChartTheme(ReferenceBars);
