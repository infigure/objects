import React from "react";
import { Checkbox } from "@base-ui/react/checkbox";
import { controlColumn, controlLabel, itemStyle, markStyle, type ParameterControlProps, useInk } from "./field";
import { readParameterToggle } from "../../Chart primitives/parts/parameter-controls";

export function BooleanCheckbox({ parameter, width, label, accentColor }: ParameterControlProps) {
  const ink = useInk();
  const id = React.useId();
  const { checked, enabled, setChecked } = readParameterToggle(parameter);
  return <div style={controlColumn(ink, width)}>
    <div style={itemStyle}>
      <Checkbox.Root id={id} checked={checked} disabled={!enabled} onCheckedChange={setChecked}
        style={(state) => ({ ...markStyle(ink, accentColor || ink.accent, state.checked),
          outline: state.focused ? `2px solid ${ink.text}` : undefined, outlineOffset: 2,
          opacity: enabled ? 1 : 0.5 })}>
        <Checkbox.Indicator>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3 3 7-7" /></svg>
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label htmlFor={id} style={{ cursor: enabled ? "pointer" : "default" }}>{controlLabel(label, parameter)}</label>
    </div>
    {parameter && !enabled && <small style={{ color: ink.muted }}>Use a boolean parameter with both values.</small>}
  </div>;
}
