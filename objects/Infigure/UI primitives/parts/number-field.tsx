import React from "react";
import { NumberField } from "@base-ui/react/number-field";
import { controlColumn, controlLabel, fieldStyle, labelStyle, numericDomain, type ParameterControlProps, useInk } from "./field";

export function NumericField({ parameter, width, label, min, max, step = 1 }: ParameterControlProps & {
  min?: number; max?: number; step?: number;
}) {
  const ink = useInk();
  const id = React.useId();
  const [draft, setDraft] = React.useState<number | null>(typeof parameter?.value === "number" ? parameter.value : null);
  const [focused, setFocused] = React.useState(false);
  const external = typeof parameter?.value === "number" ? parameter.value : null;
  React.useEffect(() => setDraft(external), [external]);
  const enabled = numericDomain(parameter);
  const buttonStyle: React.CSSProperties = {
    border: 0, background: "transparent", color: ink.muted, width: 32, height: 34,
    font: "inherit", cursor: enabled ? "pointer" : "default", flexShrink: 0,
  };
  return <div style={controlColumn(ink, width)}>
    <label htmlFor={id} style={labelStyle}>{controlLabel(label, parameter)}</label>
    <NumberField.Root id={id} value={draft} min={min} max={max}
      step={Number.isFinite(step) && step > 0 ? step : 1} disabled={!enabled}
      onValueChange={setDraft}
      onValueCommitted={(value) => parameter?.setValue(value)}>
      <NumberField.Group style={{ ...fieldStyle(ink), outline: focused ? `2px solid ${ink.accent}` : undefined, outlineOffset: 1 }}>
        <NumberField.Decrement aria-label="Decrease value" style={buttonStyle}>−</NumberField.Decrement>
        <NumberField.Input onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{ flex: 1, minWidth: 0, width: 0, border: 0, background: "transparent",
          color: ink.text, font: "inherit", textAlign: "center", fontVariantNumeric: "tabular-nums" }} />
        <NumberField.Increment aria-label="Increase value" style={buttonStyle}>+</NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
    {parameter && !enabled && <small style={{ color: ink.muted }}>Use a parameter without a fixed list of values.</small>}
  </div>;
}
