import React from "react";
import { Menu } from "@base-ui/react/menu";
import { controlColumn, controlLabel, fieldStyle, labelStyle, optionKey, optionValue, selectedOption,
  type ParameterControlProps, useInk } from "./field";

export function FilterMenu({ parameter, width, label }: ParameterControlProps) {
  const ink = useInk();
  const id = React.useId();
  const options = parameter?.options ?? [];
  const selected = selectedOption(parameter);
  const text = selected === "all" ? "All" : selected === "unmatched" ? "Current value" : String(options[Number(selected)]);
  const itemStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, padding: "7px 10px",
    fontSize: 14, borderRadius: 4, cursor: "pointer", outlineOffset: -2 };
  return <div style={controlColumn(ink, width)}>
    <span id={id} style={labelStyle}>{controlLabel(label, parameter)}</span>
    <Menu.Root>
      <Menu.Trigger aria-labelledby={id + "-value " + id} disabled={!parameter || !options.length}
        style={{ ...fieldStyle(ink), justifyContent: "space-between", padding: "0 10px", font: "inherit", cursor: "pointer" }}>
        <span id={id + "-value"}>{text}</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m3 6 5 5 5-5" /></svg>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={5} align="start" style={{ zIndex: 10000 }}>
          <Menu.Popup style={{ minWidth: 160, maxHeight: 300, overflowY: "auto", padding: 4, borderRadius: 8,
            border: `1px solid ${ink.rule}`, background: ink.surface, color: ink.text, fontFamily: ink.font,
            boxShadow: "0 8px 24px #0002" }}>
            <Menu.RadioGroup value={selected} onValueChange={(key: string) => parameter?.setValue(optionValue(key, options))}>
              {[{ key: "all", label: "All" }, ...options.map((option, index) => ({ key: optionKey(index), label: String(option) }))].map((option) =>
                <Menu.RadioItem key={option.key} value={option.key} closeOnClick
                  style={(state) => ({ ...itemStyle, background: state.highlighted ? ink.accentSoft : "transparent" })}>
                  <span style={{ width: 14 }}><Menu.RadioItemIndicator>✓</Menu.RadioItemIndicator></span>{option.label}
                </Menu.RadioItem>)}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>;
}
