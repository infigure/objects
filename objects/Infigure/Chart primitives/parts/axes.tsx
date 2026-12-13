import React from "react";
import { NUMERIC } from "./core";
import { useInk } from "./theme";

/*
 * The axes and grid every chart draws with: quiet tick labels in the muted
 * ink, a grid a shade lighter, no axis lines unless asked. They take any d3
 * scale — continuous (its ticks) or band (its domain, centred on each band).
 */

type AnyScale = {
  (value: never): number | undefined;
  domain(): unknown[];
  ticks?: (count?: number) => unknown[];
  bandwidth?: () => number;
};

const valuesOf = (scale: AnyScale, count: number, values?: readonly unknown[]) =>
  values ? [...values] : scale.ticks ? scale.ticks(count) : scale.domain();

const at = (scale: AnyScale, value: unknown) =>
  ((scale as unknown as (value: unknown) => number | undefined)(value) ?? 0) + (scale.bandwidth ? scale.bandwidth() / 2 : 0);

const keyOf = (value: unknown) => (value instanceof Date ? value.getTime() : String(value));

type AxisProps = {
  scale: AnyScale;
  /** How many ticks a continuous scale aims for. */
  ticks?: number;
  /** The exact values to label, instead of the scale's own ticks. */
  values?: readonly unknown[];
  format?: (value: never) => string;
  fontSize?: number;
  /** Draw the axis line itself. */
  line?: boolean;
  title?: string;
};

/** Labels under a plot, at `y` (the plot's height). */
export function AxisBottom({
  scale,
  y = 0,
  ticks = 5,
  values,
  format,
  fontSize = 11,
  line = false,
  title,
  width,
}: AxisProps & { y?: number; width?: number }) {
  const ink = useInk();
  const write = (format ?? String) as (value: unknown) => string;
  const range = scale.domain().length ? valuesOf(scale, ticks, values) : [];
  return (
    <g transform={`translate(0,${y})`} aria-hidden>
      {line ? <line x2={width ?? 0} stroke={ink.rule} /> : null}
      {range.map((value) => (
        <text
          key={keyOf(value)}
          x={at(scale, value)}
          y={fontSize + 6}
          textAnchor='middle'
          fontSize={fontSize}
          fill={ink.muted}
          style={NUMERIC}
        >
          {write(value)}
        </text>
      ))}
      {title ? (
        <text x={width ?? 0} y={fontSize * 2 + 12} textAnchor='end' fontSize={fontSize} fill={ink.muted}>
          {title}
        </text>
      ) : null}
    </g>
  );
}

/** Labels beside a plot, at `x` (0 for the left edge, the width for the right). */
export function AxisLeft({
  scale,
  x = 0,
  ticks = 5,
  values,
  format,
  fontSize = 11,
  line = false,
  title,
  side = "left",
  height,
}: AxisProps & { x?: number; side?: "left" | "right"; height?: number }) {
  const ink = useInk();
  const write = (format ?? String) as (value: unknown) => string;
  const offset = side === "left" ? -8 : 8;
  return (
    <g transform={`translate(${x},0)`} aria-hidden>
      {line ? <line y2={height ?? 0} stroke={ink.rule} /> : null}
      {valuesOf(scale, ticks, values).map((value) => (
        <text
          key={keyOf(value)}
          x={offset}
          y={at(scale, value)}
          dy='0.32em'
          textAnchor={side === "left" ? "end" : "start"}
          fontSize={fontSize}
          fill={ink.muted}
          style={NUMERIC}
        >
          {write(value)}
        </text>
      ))}
      {title ? (
        <text x={side === "left" ? offset : 0} y={-10} textAnchor={side === "left" ? "start" : "end"} fontSize={fontSize} fill={ink.muted}>
          {title}
        </text>
      ) : null}
    </g>
  );
}

/** Grid lines across a plot: horizontal for a value axis up the side, vertical for one along the bottom. */
export function Grid({
  scale,
  ticks = 5,
  values,
  length,
  direction = "horizontal",
  skipZero = false,
}: {
  scale: AnyScale;
  ticks?: number;
  values?: readonly unknown[];
  /** The plot's width for horizontal lines, its height for vertical ones. */
  length: number;
  direction?: "horizontal" | "vertical";
  skipZero?: boolean;
}) {
  const ink = useInk();
  return (
    <g aria-hidden>
      {valuesOf(scale, ticks, values)
        .filter((value) => !(skipZero && value === 0))
        .map((value) => {
          const position = at(scale, value);
          return direction === "horizontal" ? (
            <line key={keyOf(value)} x2={length} y1={position} y2={position} stroke={ink.grid} />
          ) : (
            <line key={keyOf(value)} y2={length} x1={position} x2={position} stroke={ink.grid} />
          );
        })}
    </g>
  );
}
