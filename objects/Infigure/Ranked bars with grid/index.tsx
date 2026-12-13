import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toRows,
  toNumber,
  toText,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type RankedGridBarsProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  primaryColor?: string;
  padding?: number;
};

function RankedGridBars({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  primaryColor: primaryColorParam = "",
  padding: paddingParam = 12,
}: RankedGridBarsProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const incoming = toRows(data);
  const rows = incoming
    .map((row) => ({ label: toText(row.label), value: toNumber(row.value) }))
    .filter((row) => Number.isFinite(row.value))
    .sort((a, b) => b.value - a.value);
  const width = Math.max(480, toNumber(widthParam) || 700);
  const height = Math.max(220, toNumber(heightParam) || 300);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const color = primaryColorParam || ink.accent;
  const [hover, setHover] = React.useState<number | null>(null);
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const left = Math.min(150, w * 0.22);
          const top = 26;
          const rowHeight = (h - top) / rows.length;
          const barWidth = w - left - 6;
          const x = d3.scaleLinear().domain([0, 30]).range([0, barWidth]);
          const active = hover == null ? null : rows[hover];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label='Ranked bars with percentage grid'
              >
                {[0, 5, 10, 15, 20, 25, 30].map((tick) => (
                  <g key={tick}>
                    <line
                      x1={left + x(tick)}
                      x2={left + x(tick)}
                      y1={top - 4}
                      y2={h}
                      stroke={tick === 0 ? ink.text : ink.grid}
                    />
                    <text
                      x={left + x(tick)}
                      y={16}
                      textAnchor='middle'
                      fill={ink.muted}
                      fontSize={11}
                    >
                      {tick}%
                    </text>
                  </g>
                ))}
                {rows.map((row, index) => {
                  const y = top + index * rowHeight + 2;
                  const focused = hover === index;
                  return (
                    <g
                      key={row.label + index}
                      opacity={hover == null || focused ? 1 : 0.38}
                    >
                      <text
                        x={left + 10}
                        y={y + rowHeight * 0.62}
                        fill='#fff'
                        fontSize={13}
                        fontWeight={700}
                      >
                        {row.value}%
                      </text>
                      <rect
                        x={left}
                        y={y}
                        width={Math.max(1, x(row.value))}
                        height={Math.max(14, rowHeight - 6)}
                        fill={color}
                        tabIndex={0}
                        role='img'
                        aria-label={row.label + ": " + row.value + "%"}
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <text
                        x={14}
                        y={y + rowHeight * 0.62}
                        fill={ink.text}
                        fontSize={14}
                      >
                        {row.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={left + x(active.value)}
                  y={top + (hover ?? 0) * rowHeight + rowHeight / 2}
                  bounds={{ width: w, height: h }}
                  title={active.label}
                  rows={[
                    {
                      label: "Share",
                      value: active.value + "%",
                      color,
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Rank",
                      value: String((hover ?? 0) + 1) + " of " + rows.length,
                    },
                  ]}
                />
              ) : null}
            </div>
          );
        }}
      </PlotArea>
    </div>
  );
}
export default withChartTheme(RankedGridBars);
