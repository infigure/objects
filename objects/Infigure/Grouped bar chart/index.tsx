import React from "react";
import * as d3 from "d3";
import {
  Legend,
  NUMERIC,
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type SegmentedComparisonBarsProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  segmentAColor?: string;
  segmentBColor?: string;
  segmentCColor?: string;
  gridColor?: string;
  axisColor?: string;
  labelColor?: string;
  padding?: number;
  groupGap?: number;
  barGap?: number;
  fontSize?: number;
};

function SegmentedComparisonBars({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  segmentAColor: segmentAColorParam = "",
  segmentBColor: segmentBColorParam = "",
  segmentCColor: segmentCColorParam = "",
  gridColor: gridColorParam = "",
  axisColor: axisColorParam = "",
  labelColor: labelColorParam = "",
  padding: paddingParam,
  groupGap: groupGapParam = 18,
  barGap: barGapParam = 4,
  fontSize: fontSizeParam = 12,
}: SegmentedComparisonBarsProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const rows = toRows(data)
    .map((row, index) => ({
      category:
        toText(row.category ?? row.label ?? row.Category) ||
        "Item " + (index + 1),
      segment: toText(row.segment ?? row.series ?? row.group) || "Segment",
      value: toNumber(row.value ?? row.metric ?? row.y ?? row.count),
    }))
    .filter((row) => Number.isFinite(row.value));
  const width = Math.max(320, toNumber(widthParam) || 640);
  const height = Math.max(220, toNumber(heightParam) || 300);
  const padding = Math.max(12, toNumber(paddingParam) || 12);
  const groupGap = Math.max(8, toNumber(groupGapParam) || 18);
  const barGap = Math.max(2, toNumber(barGapParam) || 4);
  const fontSize = Math.max(10, toNumber(fontSizeParam) || 12);
  const palette = [
    segmentAColorParam || ink.accent,
    segmentBColorParam || "#0F766E",
    segmentCColorParam || "#F59E0B",
    "#6D4AFF",
    ink.muted,
  ];
  const gridColor = gridColorParam || ink.grid;
  const axisColor = axisColorParam || ink.muted;
  const labelColor = labelColorParam || ink.text;
  const [hover, setHover] = React.useState<number | null>(null);
  const [focusSegment, setFocusSegment] = React.useState<string | null>(null);
  const categories = Array.from(new Set(rows.map((row) => row.category)));
  const segments = Array.from(new Set(rows.map((row) => row.segment)));
  const valueFor = new Map(
    rows.map((row) => [row.category + "\u0000" + row.segment, row.value])
  );

  if (rows.length === 0)
    return (
      <div
        style={{
          width,
          height,
          display: "grid",
          placeItems: "center",
          color: axisColor,
          fontFamily,
          fontSize,
        }}
      >
        Connect category, segment, and value rows.
      </div>
    );
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <Legend
        items={segments.slice(0, 5).map((segment, index) => ({
          id: segment,
          label: segment,
          color: palette[index % palette.length],
          mark: "square",
          active: focusSegment == null || focusSegment === segment,
        }))}
        onToggle={(segment) =>
          setFocusSegment((current) => (current === segment ? null : segment))
        }
      />
      <div
        style={{
          position: "relative",
          height: "calc(100% - 28px)",
          minHeight: 0,
        }}
      >
        <PlotArea onPointerLeave={() => setHover(null)}>
          {({ width: w, height: h }) => {
            const left = 44;
            const bottom = 40;
            const plotWidth = Math.max(1, w - left);
            const plotHeight = Math.max(1, h - bottom);
            const x0 = d3
              .scaleBand()
              .domain(categories)
              .range([left, w])
              .padding(0.18);
            const x1 = d3
              .scaleBand()
              .domain(segments)
              .range([0, Math.max(1, x0.bandwidth() - groupGap)])
              .padding(0.22);
            const maxValue = Math.max(1, d3.max(rows, (row) => row.value) ?? 1);
            const y = d3
              .scaleLinear()
              .domain([0, maxValue])
              .nice(4)
              .range([plotHeight, 0]);
            const active = hover == null ? null : rows[hover];
            return (
              <div style={{ position: "relative", width: w, height: h }}>
                <svg
                  width={w}
                  height={h}
                  viewBox={"0 0 " + w + " " + h}
                  role='img'
                  aria-label='Grouped bar chart'
                >
                  {y.ticks(4).map((tick) => (
                    <g key={tick}>
                      <line
                        x1={left}
                        x2={w}
                        y1={y(tick)}
                        y2={y(tick)}
                        stroke={gridColor}
                      />
                      <text
                        x={left - 10}
                        y={y(tick) + 4}
                        textAnchor='end'
                        fill={axisColor}
                        fontSize={10}
                        style={NUMERIC}
                      >
                        {d3.format(",.0f")(tick)}
                      </text>
                    </g>
                  ))}
                  {categories.map((category, categoryIndex) => (
                    <g key={category}>
                      {segments.map((segment, segmentIndex) => {
                        const rowIndex = rows.findIndex(
                          (row) =>
                            row.category === category && row.segment === segment
                        );
                        const value =
                          valueFor.get(category + "\u0000" + segment) ?? 0;
                        const x = (x0(category) ?? left) + (x1(segment) ?? 0);
                        const yPos = y(value);
                        const activeMark = hover === rowIndex;
                        return (
                          <rect
                            key={segment}
                            x={x}
                            y={yPos}
                            width={Math.max(2, x1.bandwidth())}
                            height={Math.max(0, plotHeight - yPos)}
                            rx={Math.min(4, x1.bandwidth() / 2)}
                            fill={palette[segmentIndex % palette.length]}
                            opacity={
                              focusSegment != null && focusSegment !== segment
                                ? 0.2
                                : hover == null || activeMark
                                  ? 1
                                  : 0.4
                            }
                            tabIndex={0}
                            role='img'
                            aria-label={
                              category +
                              ", " +
                              segment +
                              ": " +
                              d3.format(",.2f")(value)
                            }
                            onPointerEnter={() =>
                              setHover(rowIndex >= 0 ? rowIndex : null)
                            }
                            onFocus={() =>
                              setHover(rowIndex >= 0 ? rowIndex : null)
                            }
                            onBlur={() => setHover(null)}
                          />
                        );
                      })}
                      <text
                        x={(x0(category) ?? left) + x0.bandwidth() / 2}
                        y={plotHeight + 18}
                        textAnchor='middle'
                        fill={labelColor}
                        fontSize={fontSize - 1}
                      >
                        {category.length > 14
                          ? category.slice(0, 13) + "…"
                          : category}
                      </text>
                    </g>
                  ))}
                </svg>
                {active ? (
                  <Tooltip
                    ink={ink}
                    x={
                      (x0(active.category) ?? left) +
                      (x1(active.segment) ?? 0) +
                      x1.bandwidth() / 2
                    }
                    y={y(active.value)}
                    bounds={{ width: w, height: h }}
                    title={active.category}
                    rows={segments.map((segment, index) => ({
                      label: segment,
                      value: d3.format(",.2f")(
                        valueFor.get(active.category + "\u0000" + segment) ?? 0
                      ),
                      color: palette[index % palette.length],
                      mark: "square",
                      strong: segment === active.segment,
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

export default withChartTheme(SegmentedComparisonBars);
