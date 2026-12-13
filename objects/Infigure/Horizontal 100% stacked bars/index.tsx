import React from "react";
import * as d3 from "d3";
import {
  Legend,
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type Horizontal100StackedProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  segmentAColor?: string;
  segmentBColor?: string;
  segmentCColor?: string;
  padding?: number;
};

function Horizontal100Stacked({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  segmentAColor: segmentAColorParam = "",
  segmentBColor: segmentBColorParam = "",
  segmentCColor: segmentCColorParam = "",
  padding: paddingParam = 12,
}: Horizontal100StackedProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const rows = toRows(data)
    .map((row) => ({
      group: toText(row.group ?? row.category) || "Group",
      part: toText(row.part ?? row.segment) || "Part",
      value: Math.max(0, toNumber(row.value)),
    }))
    .filter((row) => Number.isFinite(row.value));
  const width = Math.max(320, toNumber(widthParam) || 640);
  const height = Math.max(180, toNumber(heightParam) || 300);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const palette = [
    segmentAColorParam || ink.accent,
    segmentBColorParam || ink.muted,
    segmentCColorParam || ink.context,
    ink.rule,
    ink.text,
  ];
  const colorOf = (part: string) =>
    palette[parts.indexOf(part) % palette.length] ?? ink.text;
  const [hover, setHover] = React.useState<number | null>(null);
  const [focusPart, setFocusPart] = React.useState<string | null>(null);
  const groups = Array.from(new Set(rows.map((row) => row.group)));
  const parts = Array.from(new Set(rows.map((row) => row.part)));
  const grouped = groups.map((group) => {
    const groupRows = parts
      .map((part) =>
        rows.find((row) => row.group === group && row.part === part)
      )
      .filter((row): row is (typeof rows)[number] => row !== undefined);
    const total = Math.max(
      1,
      d3.sum(groupRows, (row) => row.value)
    );
    let cursor = 0;
    return {
      group,
      items: groupRows.map((row) => {
        const start = cursor;
        cursor += row.value / total;
        return { ...row, start, end: cursor };
      }),
    };
  });
  if (!rows.length)
    return (
      <div
        style={{
          width,
          height,
          display: "grid",
          placeItems: "center",
          color: ink.muted,
          fontFamily,
        }}
      >
        Connect group, part, and value rows.
      </div>
    );
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <Legend
        items={parts.map((part, index) => ({
          id: part,
          label: part,
          color: palette[index % palette.length],
          mark: "square",
          active: focusPart == null || focusPart === part,
        }))}
        onToggle={(part) =>
          setFocusPart((current) => (current === part ? null : part))
        }
      />
      <div style={{ position: "relative", height: "calc(100% - 30px)" }}>
        <PlotArea onPointerLeave={() => setHover(null)}>
          {({ width: w, height: h }) => {
            const left = 110;
            const rowHeight = h / groups.length;
            const active = hover == null ? null : grouped[hover];
            return (
              <div style={{ position: "relative", width: w, height: h }}>
                <svg
                  width={w}
                  height={h}
                  viewBox={"0 0 " + w + " " + h}
                  role='img'
                  aria-label='Horizontal 100 percent stacked bars'
                >
                  {grouped.map((group, index) => {
                    let cursor = 0;
                    const y = index * rowHeight + rowHeight * 0.2;
                    const barHeight = Math.max(12, rowHeight * 0.58);
                    return (
                      <g
                        key={group.group}
                        opacity={hover == null || hover === index ? 1 : 0.42}
                      >
                        <text
                          x={left - 10}
                          y={y + barHeight / 2 + 4}
                          textAnchor='end'
                          fill={ink.text}
                          fontSize={12}
                        >
                          {group.group}
                        </text>
                        {group.items.map((item, itemIndex) => {
                          const x = left + cursor * (w - left);
                          const segmentWidth =
                            (item.end - item.start) * (w - left);
                          cursor = item.end;
                          const color = colorOf(item.part);
                          return (
                            <rect
                              key={item.part}
                              x={x}
                              y={y}
                              width={Math.max(1, segmentWidth)}
                              height={barHeight}
                              fill={color}
                              opacity={
                                focusPart != null && focusPart !== item.part
                                  ? 0.2
                                  : 1
                              }
                              tabIndex={0}
                              role='img'
                              aria-label={
                                group.group +
                                ", " +
                                item.part +
                                ": " +
                                d3.format(".1%")(item.end - item.start)
                              }
                              onPointerEnter={() => setHover(index)}
                              onFocus={() => setHover(index)}
                              onBlur={() => setHover(null)}
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                </svg>
                {active ? (
                  <Tooltip
                    ink={ink}
                    x={left + (w - left) / 2}
                    y={(hover ?? 0) * rowHeight + rowHeight / 2}
                    bounds={{ width: w, height: h }}
                    title={active.group}
                    rows={active.items.map((item) => ({
                      label: item.part,
                      value: d3.format(".1%")(item.end - item.start),
                      color: colorOf(item.part),
                      mark: "square" as const,
                      strong: focusPart === item.part,
                    }))}
                  />
                ) : null}
              </div>
            );
          }}
        </PlotArea>
      </div>
    </div>
  );
}
export default withChartTheme(Horizontal100Stacked);
