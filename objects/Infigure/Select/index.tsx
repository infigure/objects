"use client";

import React from "react";
import { Select as UISelect } from "@base-ui/react/select";
import { controlColumn, controlLabel, fieldLine, labelStyle, type Parameter } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

type SelectProps = { parameter?: Parameter; width?: number; height?: number; label?: string; accentColor?: string };

function Select({ parameter, width, label, accentColor }: SelectProps) {
  const ink = useInk();
  const id = React.useId();
  const options = parameter?.options ?? [];
  const index = options.findIndex((value) => Object.is(value, parameter?.value));
  const selected = parameter?.value == null ? "all" : index < 0 ? "unmatched" : String(index);
  const choices = [{ key: "all", label: "All" }, ...options.map((value, index) => ({ key: String(index), label: String(value) })),
    ...(selected === "unmatched" ? [{ key: "unmatched", label: "Current value" }] : [])];
  return <div style={controlColumn(ink, width)}>
    <span id={id} style={labelStyle}>{controlLabel(label, parameter)}</span>
    <UISelect.Root items={choices.map(({ key, label: text }) => ({ value: key, label: text }))}
      value={selected} disabled={!parameter} modal={false}
      onValueChange={(key) => { if (key !== "unmatched") parameter?.setValue(key === "all" ? null : options[Number(key)] ?? null); }}>
      <UISelect.Trigger aria-labelledby={id} style={(state) => ({
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
        minHeight: 36, width: "100%", padding: "0 10px", borderRadius: 7,
        border: `1px solid ${state.focused ? accentColor || ink.accent : fieldLine(ink)}`,
        background: ink.surface, color: ink.text, font: "inherit", fontSize: 14,
        cursor: parameter ? "pointer" : "default", opacity: parameter ? 1 : 0.55,
      })}>
        <UISelect.Value />
        <UISelect.Icon aria-hidden="true" style={{ color: ink.muted }}>⌄</UISelect.Icon>
      </UISelect.Trigger>
      <UISelect.Portal>
        <UISelect.Positioner sideOffset={5} align="start" alignItemWithTrigger={false} style={{ zIndex: 10000 }}>
          <UISelect.Popup style={{ minWidth: "var(--anchor-width)", maxHeight: 300, overflowY: "auto", padding: 4,
            background: ink.surface, color: ink.text, border: `1px solid ${ink.rule}`, borderRadius: 8,
            fontFamily: ink.font, boxShadow: "0 8px 24px #0002" }}>
            <UISelect.List>
              {choices.map((choice) => <UISelect.Item key={choice.key} value={choice.key} disabled={choice.key === "unmatched"} style={(state) => ({
                display: "flex", alignItems: "center", gap: 8, padding: "7px 9px", borderRadius: 4, fontSize: 14,
                cursor: "pointer", background: state.highlighted ? ink.accentSoft : "transparent",
              })}>
                <span style={{ width: 14, flexShrink: 0, color: accentColor || ink.accent }}><UISelect.ItemIndicator>✓</UISelect.ItemIndicator></span>
                <UISelect.ItemText>{choice.label}</UISelect.ItemText>
              </UISelect.Item>)}
            </UISelect.List>
          </UISelect.Popup>
        </UISelect.Positioner>
      </UISelect.Portal>
    </UISelect.Root>
  </div>;
}
export default withChartTheme(Select);
