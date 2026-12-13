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

type TargetVsActualBulletProps = ChartProps & {
  width?: number;
  height?: number;
  fontFamily?: string;
  trackColor?: string;
  actualColor?: string;
  targetColor?: string;
  labelColor?: string;
  valueColor?: string;
  padding?: number;
};

function TargetVsActualBullet({
  data,
  width: widthParam,
  height: heightParam,
  fontFamily: fontFamilyParam,
  trackColor: trackColorParam = "",
  actualColor: actualColorParam = "",
  targetColor: targetColorParam = "",
  labelColor: labelColorParam = "",
  valueColor: valueColorParam = "",
  padding: paddingParam,
}: TargetVsActualBulletProps) {
  const INK = useInk();
  const ink = INK;
  const fontFamily =
    (typeof fontFamilyParam === "string" && fontFamilyParam.trim()) || INK.font;
  const row = toRows(data)[0] || {};
  const label = toText(row.label ?? row.name) || "Target vs actual";
  const actual = Math.max(0, toNumber(row.actual));
  const target = Math.max(0, toNumber(row.target));
  const width = Math.max(280, toNumber(widthParam) || 520);
  const height = Math.max(120, toNumber(heightParam) || 140);
  const padding = Math.max(12, toNumber(paddingParam) || 12);
  const trackColor = trackColorParam || ink.wash;
  const actualColor = actualColorParam || ink.accent;
  const targetColor = targetColorParam || ink.text;
  const labelColor = labelColorParam || ink.text;
  const valueColor = valueColorParam || ink.text;
  const [hover, setHover] = React.useState<"actual" | "target" | null>(null);
  if (!Number.isFinite(actual) || !Number.isFinite(target))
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
        Connect label, actual, and target values.
      </div>
    );
  return (
    <div
      style={{ width, height, boxSizing: "border-box", padding, fontFamily }}
    >
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const max = Math.max(actual, target, 1);
          const x = d3
            .scaleLinear()
            .domain([0, max])
            .range([0, Math.max(1, w)]);
          const barY = Math.min(56, h * 0.48);
          const active = hover !== null;
          return (
            <div style={{ position: "relative", width: w, height: h }}>
              <svg
                width={w}
                height={h}
                viewBox={"0 0 " + w + " " + h}
                role='img'
                aria-label={label + ": actual " + actual + ", target " + target}
              >
                <text
                  x={0}
                  y={18}
                  fill={labelColor}
                  fontSize={14}
                  fontWeight={700}
                >
                  {label}
                </text>
                <text
                  x={w}
                  y={18}
                  textAnchor='end'
                  fill={valueColor}
                  fontSize={12}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {d3.format(",.0f")(actual)} / {d3.format(",.0f")(target)}
                </text>
                <rect
                  x={0}
                  y={barY}
                  width={w}
                  height={18}
                  rx={9}
                  fill={trackColor}
                />
                <rect
                  x={0}
                  y={barY}
                  width={x(actual)}
                  height={18}
                  rx={9}
                  fill={actualColor}
                  opacity={active && hover !== "actual" ? 0.55 : 1}
                  tabIndex={0}
                  role='img'
                  aria-label='Actual value'
                  onPointerEnter={() => setHover("actual")}
                  onFocus={() => setHover("actual")}
                  onBlur={() => setHover(null)}
                />
                <line
                  x1={x(target)}
                  x2={x(target)}
                  y1={barY - 8}
                  y2={barY + 26}
                  stroke={targetColor}
                  strokeWidth={3}
                  tabIndex={0}
                  onPointerEnter={() => setHover("target")}
                  onFocus={() => setHover("target")}
                  onBlur={() => setHover(null)}
                />
                <text x={0} y={barY + 48} fill={valueColor} fontSize={11}>
                  Actual {d3.format(",.0f")(actual)}
                </text>
                <text
                  x={w}
                  y={barY + 48}
                  textAnchor='end'
                  fill={valueColor}
                  fontSize={11}
                >
                  Target {d3.format(",.0f")(target)}
                </text>
              </svg>
              {active ? (
                <Tooltip
                  ink={ink}
                  x={hover === "target" ? x(target) : x(actual)}
                  y={barY + 9}
                  bounds={{ width: w, height: h }}
                  title={label}
                  rows={[
                    {
                      label: "Actual",
                      value: d3.format(",.0f")(actual),
                      color: actualColor,
                      mark: "square",
                      strong: hover === "actual",
                    },
                    {
                      label: "Target",
                      value: d3.format(",.0f")(target),
                      color: targetColor,
                      mark: "line",
                      strong: hover === "target",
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

export default withChartTheme(TargetVsActualBullet);
