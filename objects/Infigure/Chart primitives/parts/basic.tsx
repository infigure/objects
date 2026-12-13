import React from "react";
import * as d3 from "d3";
import { useInk, type Ink } from "./theme";

/*
 * What the basic charts (column, horizontal bar, highlighted lines, diverging
 * bars, scatterplot) share beyond the figure parts: their readers for the
 * settings they take, and a one-line point tooltip.
 */

export const readPalette = (value: unknown, fallback: string[]) =>
  Array.isArray(value) && value.length > 0 ? value.map(String) : fallback;

export const numberValue = (value: unknown) => {
  const next = typeof value === "number" ? value : Number(value);
  return Number.isFinite(next) ? next : null;
};

export const textValue = (value: unknown, fallback = "") => (value == null ? fallback : String(value));

/** The colours a basic chart falls back to when a setting is unset. */
export const fallbackOf = (ink: Ink) => ({
  primary: ink.accent,
  foreground: ink.text,
  muted: ink.muted,
  surface: ink.surface,
  border: ink.rule,
  font: ink.font,
});

/** A font setting: a family, or unset for the theme's. */
export const fontFamilyOf = (value: unknown, ink: Ink) =>
  typeof value === "string" && value.trim() && value !== "geist-sans" && value !== "figtree" ? value : ink.font;

export const leastSquares = (points: Array<[number, number]>) => {
  if (points.length < 2) return null;
  const meanX = d3.mean(points, (point) => point[0]) ?? 0;
  const meanY = d3.mean(points, (point) => point[1]) ?? 0;
  const numerator = d3.sum(points, ([x, y]) => (x - meanX) * (y - meanY));
  const denominator = d3.sum(points, ([x]) => (x - meanX) ** 2);
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = meanY - slope * meanX;
  const minX = d3.min(points, (point) => point[0]) ?? 0;
  const maxX = d3.max(points, (point) => point[0]) ?? minX;
  return [
    [minX, intercept + slope * minX],
    [maxX, intercept + slope * maxX],
  ] as [[number, number], [number, number]];
};

/** A heading and one value beside the pointer, kept inside the chart. */
export function PointTooltip({
  title,
  value,
  x,
  y,
  width,
  height,
  color,
  mutedColor,
}: {
  title: string;
  value: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  mutedColor: string;
}) {
  const ink = useInk();
  return (
    <div
      role='status'
      style={{
        position: "absolute",
        left: Math.min(Math.max(0, x + 12), Math.max(0, width - 180)),
        top: Math.min(Math.max(0, y + 12), Math.max(0, height - 54)),
        minWidth: 132,
        maxWidth: 180,
        padding: "7px 9px",
        borderRadius: 7,
        background: ink.surface,
        boxShadow: `0 0 0 1px ${ink.rule}, 0 6px 20px rgba(16,24,40,0.12)`,
        color,
        fontFamily: ink.font,
        fontSize: 12,
        lineHeight: 1.4,
        pointerEvents: "none",
        zIndex: 2,
      }}
    >
      <strong style={{ display: "block", fontWeight: 600 }}>{title}</strong>
      <span style={{ color: mutedColor }}>{value}</span>
    </div>
  );
}
