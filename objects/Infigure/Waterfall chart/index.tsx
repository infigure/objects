import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  type ChartProps,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type VarianceWaterfallProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  increaseColor?: string;
  decreaseColor?: string;
  totalColor?: string;
  startValue?: number;
  padding?: number;
  labelColor?: string;
  gridColor?: string;
};

function VarianceWaterfall({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  increaseColor: increaseColorParam = "",
  decreaseColor: decreaseColorParam = "",
  totalColor: totalColorParam = "",
  startValue: startValueParam = 0,
  padding: paddingParam,
  labelColor: labelColorParam = "",
  gridColor: gridColorParam = "",
}: VarianceWaterfallProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const rows = toRows(data)
    .map((row, index) => ({
      step:
        toText(row.step ?? row.category ?? row.label) || "Step " + (index + 1),
      delta: toNumber(row.delta ?? row.value ?? row.change),
    }))
    .filter((row) => Number.isFinite(row.delta));
  const width = Math.max(320, toNumber(widthParam) || 640);
  const height = Math.max(200, toNumber(heightParam) || 240);
  const padding = Math.max(12, toNumber(paddingParam) || 12);
  const increaseColor = increaseColorParam || "#059669";
  const decreaseColor = decreaseColorParam || "#DC2626";
  const totalColor = totalColorParam || ink.accent;
  const labelColor = labelColorParam || ink.text;
  const gridColor = gridColorParam || ink.grid;
  const startValue = toNumber(startValueParam) || 0;
  const [hover, setHover] = React.useState<number | null>(null);
  if (rows.length === 0)
    return (
      <div
        style={{
          width,
          height,
          display: "grid",
          placeItems: "center",
          color: labelColor,
          fontFamily,
          fontSize: 13,
        }}
      >
        Connect step and delta rows.
      </div>
    );
  let running = startValue;
  const steps = rows.map((row) => {
    const start = running;
    running += row.delta;
    return { ...row, start, end: running, total: false };
  });
  steps.push({
    step: "Net",
    delta: running - startValue,
    start: 0,
    end: running,
    total: true,
  });
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const left = 44;
          const bottom = 42;
          const plotWidth = Math.max(1, w - left);
          const plotHeight = Math.max(1, h - bottom);
          const minValue = Math.min(
            0,
            ...steps.flatMap((row) => [row.start, row.end])
          );
          const maxValue = Math.max(
            1,
            ...steps.flatMap((row) => [row.start, row.end])
          );
          const x = d3
            .scaleBand()
            .domain(steps.map((row, index) => String(index)))
            .range([left, w])
            .padding(0.28);
          const y = d3
            .scaleLinear()
            .domain([minValue, maxValue])
            .nice(4)
            .range([plotHeight, 0]);
          const active = hover == null ? null : steps[hover];
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label='Waterfall chart'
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
                      fill={labelColor}
                      fontSize={10}
                    >
                      {d3.format(",.0f")(tick)}
                    </text>
                  </g>
                ))}
                {steps.map((row, index) => {
                  const xPos = x(String(index)) ?? left;
                  const top = row.total
                    ? y(row.end)
                    : Math.min(y(row.start), y(row.end));
                  const barHeight = row.total
                    ? Math.abs(y(row.end) - y(0))
                    : Math.max(2, Math.abs(y(row.end) - y(row.start)));
                  const fill = row.total
                    ? totalColor
                    : row.delta >= 0
                      ? increaseColor
                      : decreaseColor;
                  const previous = steps[index - 1];
                  const dimmed = hover != null && hover !== index;
                  return (
                    <g key={row.step + index} opacity={dimmed ? 0.35 : 1}>
                      {previous ? (
                        <line
                          x1={(x(String(index - 1)) ?? left) + x.bandwidth()}
                          x2={xPos}
                          y1={y(previous.end)}
                          y2={y(previous.end)}
                          stroke={labelColor}
                          strokeOpacity={0.35}
                          strokeDasharray='3 3'
                        />
                      ) : null}
                      <rect
                        x={xPos}
                        y={top}
                        width={x.bandwidth()}
                        height={barHeight}
                        rx={Math.min(5, x.bandwidth() / 2)}
                        fill={fill}
                        tabIndex={0}
                        role='img'
                        aria-label={
                          row.step + ": " + d3.format(",.2f")(row.delta)
                        }
                        onPointerEnter={() => setHover(index)}
                        onFocus={() => setHover(index)}
                        onBlur={() => setHover(null)}
                      />
                      {!row.total ? (
                        <text
                          x={xPos + x.bandwidth() / 2}
                          y={top - 6}
                          textAnchor='middle'
                          fill={fill}
                          fontSize={10}
                          fontWeight={700}
                        >
                          {row.delta > 0 ? "+" : ""}
                          {d3.format(",.0f")(row.delta)}
                        </text>
                      ) : null}
                      <text
                        x={xPos + x.bandwidth() / 2}
                        y={plotHeight + 18}
                        textAnchor='middle'
                        fill={labelColor}
                        fontSize={10}
                      >
                        {row.step.length > 11
                          ? row.step.slice(0, 10) + "…"
                          : row.step}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={(x(String(hover)) ?? left) + x.bandwidth() / 2}
                  y={Math.min(plotHeight, Math.max(0, y(active.end)))}
                  bounds={{ width: w, height: h }}
                  title={active.step}
                  rows={[
                    {
                      label: active.total ? "Net" : "Change",
                      value:
                        (active.delta > 0 ? "+" : "") +
                        d3.format(",.2f")(active.delta),
                      color: active.total
                        ? totalColor
                        : active.delta >= 0
                          ? increaseColor
                          : decreaseColor,
                      mark: "square",
                      strong: true,
                    },
                    {
                      label: "Running total",
                      value: d3.format(",.2f")(active.end),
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

export default withChartTheme(VarianceWaterfall);
