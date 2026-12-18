import React from "react";
import { Checkbox } from "@base-ui/react/checkbox";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import { controlColumn, controlLabel, itemStyle, labelStyle, markStyle, optionKey, optionValue,
  type ParameterControlProps, useInk } from "./field";

/** Null selects every value. An empty array selects none. */
export function ParameterCheckboxGroup({ parameter, width, height, label, accentColor }: ParameterControlProps) {
  const ink = useInk();
  const id = React.useId();
  const options = parameter?.options ?? [];
  const current = parameter?.value;
  const selected = options.flatMap((option, index) =>
    current == null || (Array.isArray(current) ? current : [current]).some((value) => Object.is(value, option))
      ? [optionKey(index)] : []);
  const enabled = Boolean(parameter && options.length);
  return <div style={controlColumn(ink, width)}>
    <span id={id} style={labelStyle}>{controlLabel(label, parameter)}</span>
    <CheckboxGroup aria-labelledby={id} value={selected} disabled={!enabled}
      onValueChange={(keys) => parameter?.setValue(keys.length === options.length ? null : keys.map((key) => optionValue(key, options)).filter((value) => value !== null))}
      style={{ display: "flex", flexDirection: "column", gap: 2, maxHeight: Number(height) > 24 ? Number(height) - 22 : 240, overflowY: "auto" }}>
      {options.map((option, index) => {
        const key = optionKey(index);
        const inputId = id + "-" + key;
        return <div key={key} style={itemStyle}>
          <Checkbox.Root id={inputId} value={key} style={(state) => ({ ...markStyle(ink, accentColor || ink.accent, state.checked),
            outline: state.focused ? `2px solid ${ink.text}` : undefined, outlineOffset: 2 })}>
            <Checkbox.Indicator>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3 3 7-7" /></svg>
            </Checkbox.Indicator>
          </Checkbox.Root>
          <label htmlFor={inputId}>{String(option)}</label>
        </div>;
      })}
    </CheckboxGroup>
    {!enabled && <small style={{ color: ink.muted }}>Bind a parameter with available values.</small>}
  </div>;
}
