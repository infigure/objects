import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type BoxPlotProps = {
  data?: unknown;
  width?: number;
  height?: number;
  trackColor?: string;
  boxFill?: string;
  boxStroke?: string;
  medianColor?: string;
  labelColor?: string;
  padding?: number;
};

function BoxPlot({
  data,
  width = 640,
  height = 360,
  trackColor = "",
  boxFill = "",
  boxStroke = "",
  medianColor = "",
  labelColor = "",
  padding = 28,
}: BoxPlotProps) {
  const INK = useInk();
  const textColor = INK.text;
  const gridColor = INK.muted;
  const accentColor = INK.accent;
  const rows = toRows(data)
    .map((row, index) => ({
      label:
        toText(row.label ?? row.group ?? row.category) ||
        (index === 0 ? "Distribution" : "Series " + (index + 1)),
      min: toNumber(row.min),
      q1: toNumber(row.q1),
      median: toNumber(row.median),
      q3: toNumber(row.q3),
      max: toNumber(row.max),
    }))
    .filter((row) =>
      [row.min, row.q1, row.median, row.q3, row.max].every(Number.isFinite)
    );
  const w = Math.max(360, Number(width) || 640);
  const h = Math.max(220, Number(height) || 360);
  const [active, setActive] = React.useState<number | null>(null);
  const colors = {
    track: trackColor || gridColor,
    fill: boxFill || INK.surface,
    stroke: boxStroke || accentColor,
    median: medianColor || textColor,
    label: labelColor || gridColor,
  };

  if (!rows.length) {
    return (
      <div
        style={{
          width: w,
          height: h,
          display: "grid",
          placeItems: "center",
          color: colors.label,
        }}
      >
        Connect a five-number summary to render this visual.
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: INK.font,
      }}
    >
      <PlotArea>
        {({ width: pw, height: ph }) => {
          const m = {
            top: 28,
            right: 24,
            bottom: 42,
            left: Math.min(170, Math.max(92, pw * 0.2)),
          };
          const innerW = Math.max(1, pw - m.left - m.right);
          const innerH = Math.max(1, ph - m.top - m.bottom);
          const values = rows.flatMap((row) => [
            row.min,
            row.q1,
            row.median,
            row.q3,
            row.max,
          ]);
          const extent = d3.extent(values);
          const range = Math.max(1, (extent[1] || 1) - (extent[0] || 0));
          const x = d3
            .scaleLinear()
            .domain([
              (extent[0] || 0) - range * 0.05,
              (extent[1] || 1) + range * 0.05,
            ])
            .nice()
            .range([0, innerW]);
          const y = d3
            .scaleBand()
            .domain(rows.map((row) => row.label))
            .range([0, innerH])
            .padding(rows.length === 1 ? 0.45 : 0.28);
          const format = d3.format(",.2~f");
          return (
            <svg
              width={pw}
              height={ph}
              role='img'
              aria-label='Box plot'
              style={{ overflow: "visible" }}
            >
              <g transform={"translate(" + m.left + "," + m.top + ")"}>
                {x.ticks(5).map((tick) => (
                  <g key={tick} transform={"translate(" + x(tick) + ",0)"}>
                    <line y2={innerH} stroke={gridColor} strokeOpacity={0.65} />
                    <text
                      y={innerH + 26}
                      textAnchor='middle'
                      fill={colors.label}
                      fontSize={11}
                    >
                      {format(tick)}
                    </text>
                  </g>
                ))}
                {rows.map((row, index) => {
                  const y0 = y(row.label) || 0;
                  const bandH = y.bandwidth();
                  const center = y0 + bandH / 2;
                  const isActive = active === index;
                  return (
                    <g
                      key={row.label}
                      tabIndex={0}
                      role='img'
                      aria-label={row.label + ": median " + format(row.median)}
                      onPointerEnter={() => setActive(index)}
                      onPointerLeave={() => setActive(null)}
                      onFocus={() => setActive(index)}
                      onBlur={() => setActive(null)}
                      style={{ outline: "none" }}
                    >
                      <text
                        x={-14}
                        y={center + 4}
                        textAnchor='end'
                        fill={textColor}
                        fontSize={12}
                        fontWeight={isActive ? 700 : 500}
                      >
                        {row.label}
                      </text>
                      <line
                        x1={x(row.min)}
                        x2={x(row.max)}
                        y1={center}
                        y2={center}
                        stroke={colors.track}
                        strokeWidth={2}
                      />
                      <line
                        x1={x(row.min)}
                        x2={x(row.min)}
                        y1={center - bandH * 0.27}
                        y2={center + bandH * 0.27}
                        stroke={colors.track}
                        strokeWidth={2}
                      />
                      <line
                        x1={x(row.max)}
                        x2={x(row.max)}
                        y1={center - bandH * 0.27}
                        y2={center + bandH * 0.27}
                        stroke={colors.track}
                        strokeWidth={2}
                      />
                      <rect
                        x={x(row.q1)}
                        y={y0}
                        width={Math.max(2, x(row.q3) - x(row.q1))}
                        height={bandH}
                        rx={Math.min(8, bandH / 2)}
                        fill={colors.fill}
                        stroke={colors.stroke}
                        strokeWidth={2}
                        opacity={isActive ? 1 : 0.92}
                      />
                      <line
                        x1={x(row.median)}
                        x2={x(row.median)}
                        y1={y0 - 5}
                        y2={y0 + bandH + 5}
                        stroke={colors.median}
                        strokeWidth={3}
                        strokeLinecap='round'
                      />
                      {isActive ? (
                        <rect
                          x={-6}
                          y={y0 - 6}
                          width={innerW + 12}
                          height={bandH + 12}
                          rx={8}
                          fill='none'
                          stroke={accentColor}
                          strokeOpacity={0.35}
                        />
                      ) : null}
                    </g>
                  );
                })}
                <line
                  x1={0}
                  x2={innerW}
                  y1={innerH}
                  y2={innerH}
                  stroke={gridColor}
                />
              </g>
            </svg>
          );
        }}
      </PlotArea>
      {active !== null ? (
        <Tooltip
          x={Math.min(w - 230, 180)}
          y={38 + active * 38}
          bounds={{ width: w, height: h }}
          title={rows[active].label}
          rows={[
            {
              label: "Minimum",
              value: d3.format(",.2~f")(rows[active].min),
              color: colors.track,
            },
            {
              label: "Q1",
              value: d3.format(",.2~f")(rows[active].q1),
              color: colors.stroke,
            },
            {
              label: "Median",
              value: d3.format(",.2~f")(rows[active].median),
              color: colors.median,
            },
            {
              label: "Q3",
              value: d3.format(",.2~f")(rows[active].q3),
              color: colors.stroke,
            },
            {
              label: "Maximum",
              value: d3.format(",.2~f")(rows[active].max),
              color: colors.track,
            },
          ]}
          footer='Hover or focus a box to inspect'
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(BoxPlot);
