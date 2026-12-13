"use client";

import React from "react";
import { controlColumn, controlLabel, labelStyle, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

type SliderProps = {
  parameter?: Parameter;
  width?: number;
  height?: number;
  label?: string;
  accentColor?: string;
};

/**
 * Steps through a numeric parameter's values, smallest to largest, so it only
 * ever lands on one of them. All sits before the first.
 */
function Slider({ parameter, width, label = "", accentColor }: SliderProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const labelId = React.useId();
  const track = React.useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = React.useState(false);

  const steps = React.useMemo(() => {
    const numbers = (parameter?.options ?? []).map((option) => Number(option)).filter((option) => Number.isFinite(option));
    return [null, ...Array.from(new Set(numbers)).sort((left, right) => left - right)];
  }, [parameter?.options]);
  const value = parameter?.value ?? null;
  const index = value === null ? 0 : Math.max(0, steps.indexOf(Number(value)));
  const last = Math.max(steps.length - 1, 1);
  const fraction = index / last;
  const disabled = !parameter || steps.length < 2;

  const setIndex = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), steps.length - 1);
    if (clamped !== index) writeParameterValue(parameter, steps[clamped]);
  };
  const setFromPointer = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setIndex(Math.round(((clientX - rect.left) / rect.width) * last));
  };

  return (
    <div style={controlColumn(ink, width, 10)}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
        <span id={labelId} style={labelStyle}>
          {controlLabel(label, parameter)}
        </span>
        <span style={{ fontSize: 12, lineHeight: "16px", color: ink.muted, fontVariantNumeric: "tabular-nums" }}>
          {value === null ? "All" : String(value)}
        </span>
      </div>
      <div
        ref={track}
        onPointerDown={(event) => {
          if (disabled) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setFromPointer(event.clientX);
        }}
        onPointerMove={(event) => {
          if (!disabled && event.currentTarget.hasPointerCapture(event.pointerId)) setFromPointer(event.clientX);
        }}
        style={{
          position: "relative",
          height: 16,
          margin: "0 8px",
          cursor: disabled ? "default" : "pointer",
          touchAction: "none",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 6,
            height: 4,
            borderRadius: 999,
            background: `color-mix(in srgb, ${ink.text} 12%, transparent)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 6,
            height: 4,
            width: `${fraction * 100}%`,
            borderRadius: 999,
            background: accent,
          }}
        />
        <div
          role='slider'
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={labelId}
          aria-valuemin={0}
          aria-valuemax={steps.length - 1}
          aria-valuenow={index}
          aria-valuetext={value === null ? "All" : String(value)}
          aria-disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === "ArrowRight" || event.key === "ArrowUp") setIndex(index + 1);
            else if (event.key === "ArrowLeft" || event.key === "ArrowDown") setIndex(index - 1);
            else if (event.key === "Home") setIndex(0);
            else if (event.key === "End") setIndex(steps.length - 1);
            else return;
            event.preventDefault();
          }}
          style={{
            position: "absolute",
            top: 0,
            left: `calc(${fraction * 100}% - 8px)`,
            width: 16,
            height: 16,
            boxSizing: "border-box",
            borderRadius: 999,
            border: `1px solid ${focused ? ink.text : accent}`,
            background: ink.surface,
            outline: "none",
          }}
        />
      </div>
    </div>
  );
}

export default withChartTheme(Slider);
