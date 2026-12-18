import React from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { controlColumn, controlLabel, itemStyle, labelStyle, optionKey, optionValue, selectedOption,
  type ParameterControlProps, useInk } from "./field";

export function ParameterRadioGroup({ parameter, width, height, label, accentColor }: ParameterControlProps) {
  const ink = useInk();
  const id = React.useId();
  const options = parameter?.options ?? [];
  const accent = accentColor || ink.accent;
  return <div style={controlColumn(ink, width)}>
    <span id={id} style={labelStyle}>{controlLabel(label, parameter)}</span>
    <RadioGroup aria-labelledby={id} disabled={!parameter || !options.length} value={selectedOption(parameter)}
      onValueChange={(key: string) => parameter?.setValue(optionValue(key, options))}
      style={{ display: "flex", flexDirection: "column", gap: 2,
        maxHeight: Number(height) > 24 ? Number(height) - 22 : 240, overflowY: "auto" }}>
      {[{ key: "all", label: "All" }, ...options.map((option, index) => ({ key: optionKey(index), label: String(option) }))].map((option) =>
        <div key={option.key} style={itemStyle}>
          <Radio.Root id={id + "-" + option.key} value={option.key} style={(state) => ({ display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 18, height: 18, border: `1px solid ${ink.rule}`, borderRadius: "50%", boxSizing: "border-box",
            outline: state.focused ? `2px solid ${ink.text}` : undefined, outlineOffset: 2 })}>
            <Radio.Indicator style={{ width: 10, height: 10, borderRadius: "50%", background: accent }} />
          </Radio.Root>
          <label htmlFor={id + "-" + option.key}>{option.label}</label>
        </div>)}
    </RadioGroup>
  </div>;
}
