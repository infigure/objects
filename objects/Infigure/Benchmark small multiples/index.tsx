import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toRows,
  toNumber,
  toText,
  type Ink,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type BenchmarkSmallMultiplesProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  barColor?: string;
  benchmarkColor?: string;
  padding?: number;
};

function BenchmarkSmallMultiples({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  barColor: barColorParam = "",
  benchmarkColor: benchmarkColorParam = "",
  padding: paddingParam = 12,
}: BenchmarkSmallMultiplesProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const incoming = toRows(data);
  const rows = incoming.map((row) => ({
    country: toText(row.country),
    values: [
      row.value_50,
      row.value_67,
      row.value_80,
      row.value_avg,
      row.value_125,
      row.value_167,
    ].map(toNumber),
    benchmark: toNumber(row.benchmark) || 100,
  }));
  const width = Math.max(620, toNumber(widthParam) || 900);
  const height = Math.max(300, toNumber(heightParam) || 440);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const barColor = barColorParam || ink.accent;
  const benchmarkColor = benchmarkColorParam || ink.text;
  const [hover, setHover] = React.useState<{
    row: number;
    index: number;
  } | null>(null);
  const labels = ["50%", "67%", "80%", "AVG", "125%", "167%"];
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const columns = 4;
          const gap = 20;
          const cardWidth = (w - gap * (columns - 1)) / columns;
          const cardHeight = (h - gap) / 2;
          const active = hover == null ? null : rows[hover.row];
          return (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                gap,
                width: w,
                height: h,
              }}
            >
              {rows.map((row, rowIndex) => {
                const col = rowIndex % columns;
                const line = Math.floor(rowIndex / columns);
                const chartHeight = cardHeight - 48;
                const max = 180;
                const x = d3
                  .scaleBand()
                  .domain(labels)
                  .range([0, cardWidth])
                  .padding(0.08);
                const y = d3
                  .scaleLinear()
                  .domain([0, max])
                  .range([chartHeight, 0]);
                return (
                  <div
                    key={row.country}
                    style={{
                      position: "relative",
                      minWidth: 0,
                      height: cardHeight,
                      opacity:
                        hover == null || hover.row === rowIndex ? 1 : 0.38,
                    }}
                  >
                    <div
                      style={{
                        color:
                          rowIndex % 3 === 1
                            ? ink.text
                            : highlightColor(rowIndex, ink),
                        fontSize: 16,
                        fontWeight: 700,
                        marginBottom: 10,
                      }}
                    >
                      {row.country}
                    </div>
                    <svg
                      width={cardWidth}
                      height={chartHeight + 30}
                      viewBox={"0 0 " + cardWidth + " " + (chartHeight + 30)}
                      role='img'
                      aria-label={row.country + " benchmark bars"}
                    >
                      <line
                        x1={0}
                        x2={cardWidth}
                        y1={y(row.benchmark)}
                        y2={y(row.benchmark)}
                        stroke={benchmarkColor}
                        strokeWidth={2}
                      />
                      {row.values.map((value, index) => {
                        const xPos = x(labels[index]) || 0;
                        return (
                          <g key={labels[index]}>
                            <rect
                              x={xPos}
                              y={y(value)}
                              width={x.bandwidth()}
                              height={chartHeight - y(value)}
                              fill={barColor}
                              tabIndex={0}
                              role='img'
                              aria-label={
                                row.country +
                                ", " +
                                labels[index] +
                                ": " +
                                value
                              }
                              onPointerEnter={() =>
                                setHover({ row: rowIndex, index })
                              }
                              onFocus={() => setHover({ row: rowIndex, index })}
                              onBlur={() => setHover(null)}
                            />
                            <text
                              x={xPos + x.bandwidth() / 2}
                              y={chartHeight + 18}
                              textAnchor='middle'
                              fill={ink.text}
                              fontSize={9}
                              transform={
                                "rotate(-55 " +
                                (xPos + x.bandwidth() / 2) +
                                " " +
                                (chartHeight + 18) +
                                ")"
                              }
                            >
                              {labels[index]}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })}
              {active && hover ? (
                <Tooltip
                  ink={ink}
                  x={
                    (hover.index % 6) * (cardWidth / 6) +
                    (cardWidth + gap) * (hover.row % columns) +
                    30
                  }
                  y={Math.min(
                    h - 20,
                    Math.floor(hover.row / columns) * (cardHeight + gap) + 70
                  )}
                  bounds={{ width: w, height: h }}
                  title={active.country}
                  rows={[
                    {
                      label: labels[hover.index],
                      value: d3.format(".0f")(active.values[hover.index]),
                      color: barColor,
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Benchmark",
                      value: d3.format(".0f")(active.benchmark),
                      color: benchmarkColor,
                      mark: "line",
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
function highlightColor(index: number, ink: Ink) {
  return index % 3 === 0 ? ink.accent : index % 3 === 1 ? ink.text : ink.muted;
}
export default withChartTheme(BenchmarkSmallMultiples);
