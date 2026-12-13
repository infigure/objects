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

type GroupedComparisonBarsProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  primaryColor?: string;
  secondaryColor?: string;
  padding?: number;
};

type Hover = { index: number; series: "primary" | "secondary" };

function GroupedComparisonBars({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  primaryColor: primaryColorParam = "",
  secondaryColor: secondaryColorParam = "#8DA9B8",
  padding: paddingParam = 12,
}: GroupedComparisonBarsProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const incoming = toRows(data);
  const rows = incoming.map((row) => ({
    label: toText(row.label),
    a: toNumber(row.a),
    b: toNumber(row.b),
  }));
  const width = Math.max(500, toNumber(widthParam) || 760);
  const height = Math.max(240, toNumber(heightParam) || 340);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const primaryColor = primaryColorParam || ink.accent;
  const secondaryColor = secondaryColorParam || ink.muted;
  const [hover, setHover] = React.useState<Hover | null>(null);
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const left = 42;
          const bottom = 44;
          const x = d3
            .scaleBand()
            .domain(rows.map((row) => row.label))
            .range([left, w])
            .padding(0.26);
          const max = Math.max(
            1,
            d3.max(rows, (row) => Math.max(row.a, row.b)) || 1
          );
          const y = d3
            .scaleLinear()
            .domain([0, max * 1.24])
            .nice(4)
            .range([h - bottom, 0]);
          const active = hover == null ? null : rows[hover.index];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label='Grouped comparison bars'
              >
                {y.ticks(4).map((tick) => (
                  <g key={tick}>
                    <line
                      x1={left}
                      x2={w}
                      y1={y(tick)}
                      y2={y(tick)}
                      stroke={ink.grid}
                    />
                    <text
                      x={left - 8}
                      y={y(tick) + 4}
                      textAnchor='end'
                      fill={ink.muted}
                      fontSize={10}
                    >
                      {d3.format(".0f")(tick)}
                    </text>
                  </g>
                ))}
                {rows.map((row, index) => {
                  const x0 = x(row.label) || left;
                  const bw = x.bandwidth() / 2 - 3;
                  return (
                    <g
                      key={row.label + index}
                      opacity={hover == null || hover.index === index ? 1 : 0.4}
                    >
                      <rect
                        x={x0}
                        y={y(row.a)}
                        width={bw}
                        height={h - bottom - y(row.a)}
                        fill={primaryColor}
                        tabIndex={0}
                        role='img'
                        aria-label={row.label + ": primary " + row.a}
                        onPointerEnter={() =>
                          setHover({ index, series: "primary" })
                        }
                        onFocus={() => setHover({ index, series: "primary" })}
                        onBlur={() => setHover(null)}
                      />
                      <rect
                        x={x0 + bw + 6}
                        y={y(row.b)}
                        width={bw}
                        height={h - bottom - y(row.b)}
                        fill={secondaryColor}
                        tabIndex={0}
                        role='img'
                        aria-label={row.label + ": secondary " + row.b}
                        onPointerEnter={() =>
                          setHover({ index, series: "secondary" })
                        }
                        onFocus={() => setHover({ index, series: "secondary" })}
                        onBlur={() => setHover(null)}
                      />
                      <text
                        x={x0 + bw / 2}
                        y={y(row.a) - 8}
                        textAnchor='middle'
                        fill={ink.text}
                        fontSize={11}
                        fontWeight={600}
                      >
                        {d3.format(".1f")(row.a)}
                      </text>
                      <text
                        x={x0 + bw + 6 + bw / 2}
                        y={y(row.b) - 8}
                        textAnchor='middle'
                        fill={ink.text}
                        fontSize={11}
                        fontWeight={600}
                      >
                        {d3.format(".1f")(row.b)}
                      </text>
                      <text
                        x={x0 + x.bandwidth() / 2}
                        y={h - 18}
                        textAnchor='middle'
                        fill={ink.muted}
                        fontSize={10}
                      >
                        {row.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active && hover ? (
                <Tooltip
                  ink={ink}
                  x={(x(active.label) || left) + x.bandwidth() / 2}
                  y={y(active[hover.series === "primary" ? "a" : "b"])}
                  bounds={{ width: w, height: h }}
                  title={active.label}
                  rows={[
                    {
                      label: "Primary",
                      value: d3.format(".1f")(active.a),
                      color: primaryColor,
                      mark: "square",
                      strong: hover.series === "primary",
                    },
                    {
                      label: "Secondary",
                      value: d3.format(".1f")(active.b),
                      color: secondaryColor,
                      mark: "square",
                      strong: hover.series === "secondary",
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
export default withChartTheme(GroupedComparisonBars);
