"use client";

import React from "react";
import { Combobox as UICombobox } from "@base-ui/react/combobox";
import { controlColumn, controlLabel, fieldLine, labelStyle, type Parameter } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

type ComboboxProps = { parameter?: Parameter; width?: number; height?: number; label?: string; accentColor?: string };

function Combobox({ parameter, width, label, accentColor }: ComboboxProps) {
  const ink = useInk();
  const id = React.useId();
  const options = parameter?.options ?? [];
  const index = options.findIndex((value) => Object.is(value, parameter?.value));
  const selected = parameter?.value == null ? "all" : index < 0 ? "unmatched" : String(index);
  const choices = [{ key: "all", label: "All" }, ...options.map((value, index) => ({ key: String(index), label: String(value) })),
    ...(selected === "unmatched" ? [{ key: "unmatched", label: "Current value" }] : [])];
  const labelOf = (key: string) => choices.find((choice) => choice.key === key)?.label ?? "All";
  return <div style={controlColumn(ink, width)}>
    <span id={id} style={labelStyle}>{controlLabel(label, parameter)}</span>
    <UICombobox.Root items={choices.map((choice) => choice.key)} value={selected} disabled={!parameter}
      itemToStringLabel={labelOf} filter={(key: string, query) => labelOf(key).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())}
      onValueChange={(key) => { if (key !== "unmatched") parameter?.setValue(key == null || key === "all" ? null : options[Number(key)] ?? null); }}>
      <UICombobox.InputGroup style={{ display: "flex", alignItems: "center", minHeight: 36, borderRadius: 7,
        border: `1px solid ${fieldLine(ink)}`, background: ink.surface, color: ink.text }}>
        <UICombobox.Input aria-labelledby={id} placeholder="Search values" style={(state) => ({
          flex: 1, width: 0, minWidth: 0, border: 0, padding: "0 10px", height: 34, background: "transparent",
          color: ink.text, font: "inherit", fontSize: 14, outline: state.focused ? `2px solid ${accentColor || ink.accent}` : undefined,
          outlineOffset: -2, borderRadius: 6,
        })} />
        <UICombobox.Trigger aria-label="Show values" style={{ border: 0, background: "transparent", color: ink.muted,
          minWidth: 30, minHeight: 32, cursor: "pointer" }}>⌄</UICombobox.Trigger>
      </UICombobox.InputGroup>
      <UICombobox.Portal>
        <UICombobox.Positioner sideOffset={5} align="start" style={{ zIndex: 10000 }}>
          <UICombobox.Popup style={{ minWidth: "var(--anchor-width)", maxHeight: 300, overflowY: "auto", padding: 4,
            background: ink.surface, color: ink.text, border: `1px solid ${ink.rule}`, borderRadius: 8,
            fontFamily: ink.font, boxShadow: "0 8px 24px #0002" }}>
            <UICombobox.Empty style={{ padding: 8, color: ink.muted, fontSize: 13 }}>No matching values</UICombobox.Empty>
            <UICombobox.List>
              {(key: string) => <UICombobox.Item key={key} value={key} disabled={key === "unmatched"} style={(state) => ({
                display: "flex", alignItems: "center", gap: 8, padding: "7px 9px", borderRadius: 4, fontSize: 14,
                cursor: "pointer", background: state.highlighted ? ink.accentSoft : "transparent",
              })}>
                <span style={{ width: 14, color: accentColor || ink.accent }}><UICombobox.ItemIndicator>✓</UICombobox.ItemIndicator></span>
                {labelOf(key)}
              </UICombobox.Item>}
            </UICombobox.List>
          </UICombobox.Popup>
        </UICombobox.Positioner>
      </UICombobox.Portal>
    </UICombobox.Root>
  </div>;
}
export default withChartTheme(Combobox);
