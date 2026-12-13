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

type ActualProjectedBarsProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  actualColor?: string;
  forecastColor?: string;
  remainderColor?: string;
  padding?: number;
};

function ActualProjectedBars({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  actualColor: actualColorParam = "",
  forecastColor: forecastColorParam = "",
  remainderColor: remainderColorParam = "#CBD5E1",
  padding: paddingParam = 12,
}: ActualProjectedBarsProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const incoming = toRows(data);
  const rows = incoming.map((row) => ({
    label: toText(row.label),
    actual: toNumber(row.actual),
    forecast: toNumber(row.forecast),
    remainder: toNumber(row.remainder),
  }));
  const width = Math.max(480, toNumber(widthParam) || 700);
  const height = Math.max(220, toNumber(heightParam) || 300);
  const padding = Math.max(8, toNumber(paddingParam) || 12);
  const actualColor = actualColorParam || ink.accent;
  const forecastColor = forecastColorParam || ink.text;
  const remainderColor = remainderColorParam || ink.muted;
  const [hover, setHover] = React.useState<number | null>(null);
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const left = Math.min(130, w * 0.2);
          const rowHeight = h / rows.length;
          const barWidth = w - left;
          const active = hover == null ? null : rows[hover];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label='Actual and projected horizontal bars'
              >
                <defs>
                  <pattern
                    id='forecast-stripes'
                    width='8'
                    height='8'
                    patternUnits='userSpaceOnUse'
                    patternTransform='rotate(45)'
                  >
                    <rect
                      width='8'
                      height='8'
                      fill={forecastColor}
                      opacity='0.12'
                    />
                    <rect width='3' height='8' fill={forecastColor} />
                  </pattern>
                </defs>
                {rows.map((row, index) => {
                  const y = index * rowHeight + 3;
                  const actualWidth = (row.actual / 32) * barWidth;
                  const forecastWidth = (row.forecast / 32) * barWidth;
                  const remainderWidth = (row.remainder / 32) * barWidth;
                  return (
                    <g
                      key={row.label + index}
                      opacity={hover == null || hover === index ? 1 : 0.38}
                    >
                      <text
                        x={left - 10}
                        y={y + rowHeight * 0.62}
                        textAnchor='end'
                        fill={ink.text}
                        fontSize={13}
                      >
                        {row.label}
                      </text>
                      <rect
                        x={left}
                        y={y}
                        width={actualWidth}
                        height={rowHeight - 6}
                        fill={actualColor}
                        tabIndex={0}
                        role='img'
                        aria-label={row.label + ": " + row.actual + "% actual"}
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <rect
                        x={left + actualWidth}
                        y={y}
                        width={forecastWidth}
                        height={rowHeight - 6}
                        fill='url(#forecast-stripes)'
                        tabIndex={0}
                        role='img'
                        aria-label={
                          row.label + ": " + row.forecast + "% projected"
                        }
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <rect
                        x={left + actualWidth + forecastWidth}
                        y={y}
                        width={remainderWidth}
                        height={rowHeight - 6}
                        fill={remainderColor}
                        tabIndex={0}
                        role='img'
                        aria-label={
                          row.label + ": " + row.remainder + "% remaining"
                        }
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      <text
                        x={left + 10}
                        y={y + rowHeight * 0.62}
                        fill='#fff'
                        fontSize={13}
                        fontWeight={700}
                      >
                        {row.actual}%
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={left + (active.actual / 32) * barWidth}
                  y={(hover ?? 0) * rowHeight + rowHeight / 2}
                  bounds={{ width: w, height: h }}
                  title={active.label}
                  rows={[
                    {
                      label: "Actual",
                      value: active.actual + "%",
                      color: actualColor,
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Projected",
                      value: active.forecast + "%",
                      color: forecastColor,
                      mark: "square",
                    },
                    {
                      label: "Remaining",
                      value: active.remainder + "%",
                      color: remainderColor,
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
export default withChartTheme(ActualProjectedBars);
