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

/** Diverging bars: rows bound as `data`, every setting a prop of its own. */
type DivergingBarsProps = ChartProps & {
  responses?: string;
  labelColor?: string;
  axisColor?: string;
  sort?: string;
  palette?: string;
  colors?: string;
};

function DivergingBars({ data, width = 640, height = 360, theme: _theme,
  responses: responsesSetting,
  labelColor: labelColorSetting,
  axisColor: axisColorSetting,
  sort,
  palette,
  colors: colorsSetting,
}: DivergingBarsProps) {
  const INK = useInk();
  const FALLBACK = fallbackOf(INK);
  const rows = React.useMemo(() => toRows(data), [data]);
  const [active, setActive] = useState<string | null>(null);
  const responses = useMemo(() => {
    const configured = textValue(responsesSetting)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    return configured.length > 0
      ? configured
      : Array.from(new Set(rows.map((row) => textValue(row.response)))).filter(
          Boolean
        );
  }, [responsesSetting, rows]);
  const grouped = useMemo(() => {
    const byItem = d3.group(rows, (row) => textValue(row.item, "Item"));
    return Array.from(byItem, ([item, itemRows], index) => {
      const shares = responses.map((response) =>
        d3.sum(
          itemRows.filter((row) => textValue(row.response) === response),
          (row) => numberValue(row.share) ?? 0
        )
      );
      const middle = (responses.length - 1) / 2;
      const negative = d3.sum(shares.slice(0, Math.ceil(middle)));
      const positive = d3.sum(shares.slice(Math.floor(middle) + 1));
      return { item, shares, index, net: positive - negative };
    });
  }, [responses, rows]);
  const labelColor = readColor(labelColorSetting, FALLBACK.foreground);
  const axisColor = readColor(axisColorSetting, FALLBACK.muted);
  if (!grouped.length || !responses.length)
    return <Empty width={width} height={height} />;
  const sorted = [...grouped].sort((a, b) =>
    sort === "agree"
      ? b.net - a.net
      : sort === "disagree"
        ? a.net - b.net
        : a.index - b.index
  );
  const margin = {
    top: 22,
    right: 18,
    bottom: 22,
    left: Math.min(190, Math.max(100, width * 0.28)),
  };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = Math.max(1, height - margin.top - margin.bottom);
  const rowHeight = Math.max(28, innerHeight / sorted.length);
  const scale = d3.scaleLinear().domain([-100, 100]).range([0, innerWidth]);
  const zero = scale(0);
  const defaultColors = readPalette(palette, [
    "#b91c1c",
    "#f59e0b",
    "#d1d5db",
    "#60a5fa",
    "#2563eb",
  ]);
  const colors = textValue(colorsSetting)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: INK.font,
      }}
    >
      <svg width={width} height={height} role='img' aria-label='Diverging bars'>
        <g transform={`translate(${margin.left},${margin.top})`}>
          <line
            x1={zero}
            x2={zero}
            y1={0}
            y2={rowHeight * sorted.length}
            stroke={labelColor}
            strokeOpacity={0.5}
          />
          {sorted.map((entry, rowIndex) => {
            let cursor = scale(
              -d3.sum(
                entry.shares.slice(0, Math.ceil((responses.length - 1) / 2))
              ) -
                (responses.length % 2
                  ? entry.shares[Math.floor(responses.length / 2)] / 2
                  : 0)
            );
            const focused = active === entry.item;
            return (
              <g
                key={entry.item}
                transform={`translate(0,${rowIndex * rowHeight})`}
                opacity={active && !focused ? 0.35 : 1}
                onPointerEnter={() => setActive(entry.item)}
                onPointerLeave={() => setActive(null)}
              >
                <text
                  x={-10}
                  y={rowHeight / 2}
                  textAnchor='end'
                  dominantBaseline='middle'
                  fill={labelColor}
                  fontSize={12}
                >
                  {entry.item}
                </text>
                {entry.shares.map((share, index) => {
                  const start = cursor;
                  const segment = scale(share) - scale(0);
                  cursor += segment;
                  return (
                    <rect
                      key={responses[index]}
                      x={start}
                      y={Math.max(3, rowHeight * 0.2)}
                      width={Math.max(0, segment - 1)}
                      height={Math.max(10, rowHeight * 0.6)}
                      fill={
                        colors[index] ??
                        defaultColors[index % defaultColors.length]
                      }
                    />
                  );
                })}
              </g>
            );
          })}
        </g>
      </svg>
      {active ? (
        <PointTooltip
          title={active}
          value='Selected response distribution'
          x={width / 2}
          y={12}
          width={width}
          height={height}
          color={labelColor}
          mutedColor={axisColor}
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(DivergingBars);
