import React, { useMemo, useState } from "react";
import * as d3 from "d3";
import {
  Empty,
  readColor,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
} from "../Chart primitives/parts/figure";
import { fallbackOf, readPalette, numberValue, textValue, PointTooltip } from "../Chart primitives/parts/basic";

/** Highlighted lines: rows bound as `data`, every setting a prop of its own. */
type HighlightedLinesProps = ChartProps & {
  axisColor?: string;
  labelColor?: string;
  palette?: string;
  highlight?: string;
  accent?: string;
  unit?: string;
};

function HighlightedLines({ data, width = 640, height = 360, theme: _theme,
  axisColor: axisColorSetting,
  labelColor: labelColorSetting,
  palette,
  highlight,
  accent,
  unit,
}: HighlightedLinesProps) {
  const INK = useInk();
  const FALLBACK = fallbackOf(INK);
  const rows = React.useMemo(() => toRows(data), [data]);
  const [active, setActive] = useState<string | null>(null);
  const series = useMemo(() => {
    const grouped = d3.group(
      rows.map((row, index) => ({
        series: textValue(row.series, "Series"),
        x: textValue(row.x, String(index)),
        y: numberValue(row.y),
      })),
      (row) => row.series
    );
    return Array.from(grouped, ([name, values]) => ({
      name,
      values: values.filter(
        (row): row is typeof row & { y: number } => row.y !== null
      ),
    }));
  }, [rows]);
  const axisColor = readColor(axisColorSetting, FALLBACK.muted);
  const labelColor = readColor(labelColorSetting, FALLBACK.foreground);
  if (!series.some((entry) => entry.values.length > 0))
    return <Empty width={width} height={height} />;
  const margin = { top: 20, right: 18, bottom: 34, left: 48 };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);
  const allValues = series.flatMap((entry) => entry.values.map((row) => row.y));
  const xDomain = Array.from(
    new Set(series.flatMap((entry) => entry.values.map((row) => row.x)))
  );
  const x = d3.scalePoint().domain(xDomain).range([0, innerWidth]).padding(0.2);
  const y = d3
    .scaleLinear()
    .domain(d3.extent(allValues) as [number, number])
    .nice()
    .range([innerHeight, 0]);
  const colors = readPalette(palette, [
    FALLBACK.primary,
    "#4f46e5",
    "#0f766e",
    "#d97706",
    "#db2777",
  ]);
  const selected = textValue(highlight);
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: INK.font,
      }}
    >
      <svg
        width={width}
        height={height}
        role='img'
        aria-label='Highlighted lines'
      >
        <g transform={`translate(${margin.left},${margin.top})`}>
          {y.ticks(4).map((tick) => (
            <line
              key={tick}
              x1={0}
              x2={innerWidth}
              y1={y(tick)}
              y2={y(tick)}
              stroke={axisColor}
              strokeOpacity={0.16}
            />
          ))}
          {series.map((entry, index) => {
            const color =
              index === 0
                ? readColor(accent, colors[0])
                : colors[index % colors.length];
            const dimmed = Boolean(selected) && selected !== entry.name;
            const line = d3
              .line<{ x: string; y: number }>()
              .x((row) => x(row.x) ?? 0)
              .y((row) => y(row.y));
            return (
              <g
                key={entry.name}
                opacity={dimmed ? 0.2 : 1}
                onPointerEnter={() => setActive(entry.name)}
                onPointerLeave={() => setActive(null)}
              >
                <path
                  d={line(entry.values) ?? ""}
                  fill='none'
                  stroke={color}
                  strokeWidth={active === entry.name ? 3 : 2}
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                {entry.values.map((row) => (
                  <circle
                    key={`${entry.name}-${row.x}`}
                    cx={x(row.x) ?? 0}
                    cy={y(row.y)}
                    r={active === entry.name ? 4 : 3}
                    fill={color}
                  />
                ))}
              </g>
            );
          })}
          {xDomain.map((tick) => (
            <text
              key={tick}
              x={x(tick)}
              y={innerHeight + 22}
              textAnchor='middle'
              fill={axisColor}
              fontSize={11}
            >
              {tick}
            </text>
          ))}
        </g>
      </svg>
      {active ? (
        <PointTooltip
          title={active}
          value={textValue(unit)}
          x={width / 2}
          y={16}
          width={width}
          height={height}
          color={labelColor}
          mutedColor={axisColor}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(HighlightedLines);
