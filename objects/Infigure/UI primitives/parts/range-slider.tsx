import React from "react";
import { Slider } from "@base-ui/react/slider";
import { controlColumn, controlLabel, labelStyle, numericBounds, numericDomain, type ParameterControlProps, useInk } from "./field";

export function RangeSlider({ parameter, width, label, accentColor, min = 0, max = 100, step = 1 }: ParameterControlProps & {
  min?: number; max?: number; step?: number;
}) {
  const ink = useInk();
  const id = React.useId();
  const [focusedThumb, setFocusedThumb] = React.useState<number | null>(null);
  const bounds = numericBounds(min, max, step);
  const readRange = () => {
    const value = parameter?.value;
    if (!Array.isArray(value) || value.length !== 2 || !value.every((item) => typeof item === "number" && Number.isFinite(item))) return [bounds.min, bounds.max];
    const clamp = (n: number) => Math.max(bounds.min, Math.min(bounds.max, n));
    return [clamp(Number(value[0])), clamp(Number(value[1]))].sort((a, b) => a - b);
  };
  const external = readRange();
  const [draft, setDraft] = React.useState(external);
  React.useEffect(() => setDraft([external[0], external[1]]), [external[0], external[1]]); // Sync external changes.
  const enabled = numericDomain(parameter);
  const accent = accentColor || ink.accent;
  return <div style={controlColumn(ink, width)}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
      <span id={id} style={labelStyle}>{controlLabel(label, parameter)}</span>
      <span style={{ ...labelStyle, color: ink.muted, fontVariantNumeric: "tabular-nums" }}>{draft[0]} – {draft[1]}</span>
    </div>
    <Slider.Root aria-labelledby={id} {...bounds} value={draft} disabled={!enabled}
      onValueChange={setDraft} onValueCommitted={(value) => parameter?.setValue([...value])}>
      <Slider.Control style={{ display: "flex", alignItems: "center", width: "calc(100% - 16px)", margin: "0 8px", height: 26, touchAction: "none" }}>
        <Slider.Track style={{ position: "relative", width: "100%", height: 5, borderRadius: 99, background: ink.grid }}>
          <Slider.Indicator style={{ position: "absolute", height: "100%", borderRadius: 99, background: accent }} />
          {[0, 1].map((index) => <Slider.Thumb key={index} index={index}
            aria-label={index === 0 ? "Minimum" : "Maximum"}
            onFocus={() => setFocusedThumb(index)} onBlur={() => setFocusedThumb(null)}
            style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${accent}`, background: ink.surface,
              boxSizing: "border-box", outline: focusedThumb === index ? `2px solid ${ink.text}` : undefined, outlineOffset: 2 }} />)}
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
    <button type="button" disabled={!enabled || parameter?.value == null} onClick={() => parameter?.setValue(null)}
      style={{ alignSelf: "flex-start", background: "transparent", border: 0, padding: 0, color: ink.muted, fontSize: 12, cursor: "pointer" }}>Clear range</button>
  </div>;
}
