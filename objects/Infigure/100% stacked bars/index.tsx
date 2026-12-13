"use client";

import React from "react";
import * as d3 from "d3";
import {
  Legend,
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type Segment = { group: string; part: string; value: number };
type StackedBarsProps = {
  data?: unknown;
  width: number;
  height: number;
  segmentAColor?: string;
  segmentBColor?: string;
  segmentCColor?: string;
  padding?: number;
  bandRadius?: number;
  labelColor?: string;
  gridColor?: string;
};

function StackedBars({ data, width, height, segmentAColor, segmentBColor, segmentCColor, padding = 12, bandRadius = 8, labelColor, gridColor }: StackedBarsProps) {
  const INK = useInk();
  const rawRows = toRows(data);
  const rows: Segment[] = rawRows.flatMap((row, index) => {
    const group = toText(row.group ?? row.category ?? row.country) || `Group ${index + 1}`;
    const part = toText(row.part ?? row.segment);
    const value = toNumber(row.value ?? row.share ?? row.percent);
    if (part && Number.isFinite(value)) return [{ group, part, value: Math.max(0, value) }];
    return ["capital", "urban", "rural"].flatMap((key) => {
      const next = toNumber(row[key]);
      return Number.isFinite(next) ? [{ group, part: key[0].toUpperCase() + key.slice(1), value: Math.max(0, next) }] : [];
    });
  });
  const foreground = labelColor || INK.text;
  const muted = INK.muted;
  const grid = gridColor || INK.muted;
  const palette = INK.series;
  const colors = [segmentAColor || palette[0], segmentBColor || palette[1], segmentCColor || palette[2], ...palette.slice(3)];
  const plotWidth = Math.max(320, Number(width) || 640);
  const plotHeight = Math.max(180, Number(height) || 240);
  const [hover, setHover] = React.useState<number | null>(null);
  const [focusPart, setFocusPart] = React.useState<string | null>(null);
  const groups = Array.from(new Set(rows.map((row) => row.group)));
  const parts = Array.from(new Set(rows.map((row) => row.part)));
  const grouped = groups.map((group) => {
    const values = parts.map((part) => rows.find((row) => row.group === group && row.part === part)).filter((row): row is Segment => Boolean(row));
    const total = Math.max(1, d3.sum(values, (row) => row.value));
    let offset = 0;
    return { group, items: values.map((row) => { const start = offset; offset += row.value / total; return { ...row, start, end: offset }; }) };
  });
  if (!rows.length) return <div style={{ width: plotWidth, height: plotHeight, display: "grid", placeItems: "center", color: foreground, fontFamily: INK.font, fontSize: 13 }}>Connect group, part, and value rows.</div>;

  return (
    <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: Math.max(12, padding), fontFamily: INK.font }}>
      <Legend items={parts.slice(0, 8).map((part, index) => ({ id: part, label: part, color: colors[index % colors.length], mark: "square", active: focusPart == null || focusPart === part }))} onToggle={(part) => setFocusPart((current) => current === part ? null : part)} />
      <div style={{ position: "relative", height: "calc(100% - 28px)", minHeight: 0 }}>
        <PlotArea onPointerLeave={() => setHover(null)}>
          {({ width: innerWidth, height: innerHeight }) => {
            const left = 38;
            const bottom = 40;
            const plotHeightInner = Math.max(1, innerHeight - bottom);
            const x = d3.scaleBand<string>().domain(groups).range([left, innerWidth]).padding(0.2);
            const y = d3.scaleLinear().domain([0, 1]).range([plotHeightInner, 0]);
            const active = hover == null ? null : grouped[hover];
            return (
              <div style={{ position: "relative", width: innerWidth, height: innerHeight }}>
                <svg width={innerWidth} height={innerHeight} role='img' aria-label='100 percent stacked bar chart'>
                  {[0, 0.25, 0.5, 0.75, 1].map((tick) => <g key={tick}><line x1={left} x2={innerWidth} y1={y(tick)} y2={y(tick)} stroke={grid} strokeOpacity={0.42} /><text x={left - 8} y={y(tick) + 4} textAnchor='end' fill={foreground} fontSize={10}>{Math.round(tick * 100)}%</text></g>)}
                  {grouped.map((group, groupIndex) => {
                    const xPosition = x(group.group) ?? left;
                    return <g key={group.group} opacity={hover == null || hover === groupIndex ? 1 : 0.38}>{group.items.map((item, itemIndex) => { const partIndex = parts.indexOf(item.part); const fill = colors[partIndex % colors.length]; return <rect key={item.part} x={xPosition} y={y(item.end)} width={x.bandwidth()} height={Math.max(1, y(item.start) - y(item.end))} rx={itemIndex === 0 || itemIndex === group.items.length - 1 ? Math.min(bandRadius, x.bandwidth() / 2) : 0} fill={fill} opacity={focusPart != null && focusPart !== item.part ? 0.2 : 1} tabIndex={0} role='img' aria-label={`${group.group}, ${item.part}: ${d3.format(".0%")(item.end - item.start)}`} onPointerEnter={() => setHover(groupIndex)} onFocus={() => setHover(groupIndex)} onBlur={() => setHover(null)} />; })}<text x={xPosition + x.bandwidth() / 2} y={plotHeightInner + 18} textAnchor='middle' fill={foreground} fontSize={10}>{group.group.length > 12 ? `${group.group.slice(0, 11)}…` : group.group}</text></g>;
                  })}
                </svg>
                {active ? <Tooltip x={(x(active.group) ?? left) + x.bandwidth() / 2} y={y(0.5)} bounds={{ width: innerWidth, height: innerHeight }} title={active.group} rows={active.items.map((item) => ({ label: item.part, value: d3.format(".1%")(item.end - item.start), color: colors[parts.indexOf(item.part) % colors.length], mark: "square", strong: focusPart === item.part }))} /> : null}
              </div>
            );
          }}
        </PlotArea>
      </div>
    </div>
  );
}

export default withChartTheme(StackedBars);
