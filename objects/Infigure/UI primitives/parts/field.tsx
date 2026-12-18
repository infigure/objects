import React from "react";
export { useInk, withChartTheme } from "../../Chart primitives/parts/theme";
export type { Ink } from "../../Chart primitives/parts/theme";
export { controlColumn, controlLabel, fieldLine, labelStyle, writeParameterValue } from "../../Chart primitives/parts/control";
export type { Parameter, ParameterScalar, ParameterControlProps } from "../../Chart primitives/parts/control";
import { fieldLine, type Parameter, type ParameterScalar } from "../../Chart primitives/parts/control";
import type { Ink } from "../../Chart primitives/parts/theme";

/** A domain's values keep their original types, even when their labels match. */
export const optionKey = (index: number) => String(index);
export const selectedOption = (parameter?: Parameter): string => {
  if (parameter?.value == null) return "all";
  const index = parameter.options.findIndex((option) => Object.is(option, parameter.value));
  return index < 0 ? "unmatched" : optionKey(index);
};
export const optionValue = (key: string, options: ReadonlyArray<ParameterScalar>): ParameterScalar | null =>
  key === "all" ? null : options[Number(key)] ?? null;

export const fieldStyle = (ink: Ink): React.CSSProperties => ({
  display: "flex", alignItems: "center", minHeight: 36, boxSizing: "border-box",
  border: `1px solid ${fieldLine(ink)}`, borderRadius: 7, background: ink.surface, color: ink.text,
});
export const itemStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 8, minHeight: 28, cursor: "pointer", fontSize: 14,
};
export const markStyle = (ink: Ink, accent: string, checked = false): React.CSSProperties => ({
  display: "inline-flex", flexShrink: 0, alignItems: "center", justifyContent: "center",
  width: 18, height: 18, boxSizing: "border-box", border: `1px solid ${ink.rule}`,
  borderRadius: 4, color: ink.text,
  background: checked ? `color-mix(in srgb, ${accent} 35%, ${ink.surface})` : ink.surface,
});
export const numericDomain = (parameter?: Parameter) =>
  Boolean(parameter && !(parameter.hasDomain ?? Boolean(parameter.options.length)));
export const numericBounds = (min: number, max: number, step: number) => {
  const low = Number.isFinite(min) ? min : 0;
  const high = Number.isFinite(max) && max > low ? max : low + 100;
  return { min: low, max: high, step: Number.isFinite(step) && step > 0 ? step : 1 };
};
