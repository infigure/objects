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

type PopulationPyramidProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  maleColor?: string;
  femaleColor?: string;
  padding?: number;
};

function PopulationPyramid({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  maleColor: maleColorParam = "#B8D0D9",
  femaleColor: femaleColorParam = "",
  padding: paddingParam = 12,
}: PopulationPyramidProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const incoming = toRows(data);
  const rows = incoming.map((row) => ({
    label: toText(row.label),
    male: toNumber(row.male),
    female: toNumber(row.female),
  }));
  const width = Math.max(520, toNumber(widthParam) || 760);
  const height = Math.max(220, toNumber(heightParam) || 320);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const femaleColor = femaleColorParam || ink.accent;
  const [hover, setHover] = React.useState<number | null>(null);
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const center = w * 0.48;
          const half = Math.min(w * 0.38, center - 34);
          const rowHeight = (h - 28) / rows.length;
          const max = Math.max(
            1,
            d3.max(rows, (row) => Math.max(row.male, row.female)) || 1
          );
          const x = d3.scaleLinear().domain([0, max]).range([0, half]);
          const active = hover == null ? null : rows[hover];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 18,
                  height: 24,
                  color: ink.text,
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                <span>Men</span>
                <span>Women</span>
              </div>
              <svg
                width={w}
                height={h - 24}
                viewBox={"0 0 " + w + " " + (h - 24)}
                role='img'
                aria-label='Diverging population bars for men and women'
              >
                {rows.map((row, index) => {
                  const y = index * rowHeight + 3;
                  const focused = hover === index;
                  return (
                    <g
                      key={row.label + index}
                      opacity={hover == null || focused ? 1 : 0.35}
                    >
                      <line
                        x1={20}
                        x2={w - 20}
                        y1={y + rowHeight - 2}
                        y2={y + rowHeight - 2}
                        stroke={ink.grid}
                        strokeDasharray='2 3'
                      />
                      <rect
                        x={center - x(row.male)}
                        y={y}
                        width={x(row.male)}
                        height={rowHeight - 6}
                        fill={maleColorParam}
                        tabIndex={0}
                        role='img'
                        aria-label={row.label + ": men " + row.male}
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <rect
                        x={center}
                        y={y}
                        width={x(row.female)}
                        height={rowHeight - 6}
                        fill={femaleColor}
                        tabIndex={0}
                        role='img'
                        aria-label={row.label + ": women " + row.female}
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <text
                        x={center - 10}
                        y={y + rowHeight * 0.62}
                        textAnchor='end'
                        fill={ink.text}
                        fontSize={12}
                      >
                        {row.male}
                      </text>
                      <text
                        x={center + x(row.female) + 10}
                        y={y + rowHeight * 0.62}
                        fill={ink.text}
                        fontSize={12}
                      >
                        {row.female}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={center}
                  y={24 + (hover ?? 0) * rowHeight + rowHeight / 2}
                  bounds={{ width: w, height: h }}
                  title={active.label}
                  rows={[
                    {
                      label: "Men",
                      value: d3.format(",.0f")(active.male),
                      color: maleColorParam,
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Women",
                      value: d3.format(",.0f")(active.female),
                      color: femaleColor,
                      mark: "square",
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
export default withChartTheme(PopulationPyramid);
