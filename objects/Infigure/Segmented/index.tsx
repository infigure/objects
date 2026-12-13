"use client";

import React from "react";
import { controlColumn, controlLabel, fieldLine, labelStyle, readableOn, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

type SegmentedProps = {
  parameter?: Parameter;
  width?: number;
  height?: number;
  label?: string;
  accentColor?: string;
};

/** Every value of the parameter as one button of a row, All first. */
function Segmented({ parameter, width, label = "", accentColor }: SegmentedProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const labelId = React.useId();
  const items: Array<string | number | boolean | null> = [null, ...(parameter?.options ?? [])];
  const value = parameter?.value ?? null;
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item !== null && value !== null && String(item) === String(value)),
  );
  const buttons = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [focusedIndex, setFocusedIndex] = React.useState<number | null>(null);

  const select = (index: number) => {
    const next = (index + items.length) % items.length;
    writeParameterValue(parameter, items[next]);
    buttons.current[next]?.focus();
  };

  return (
    <div style={controlColumn(ink, width)}>
      <span id={labelId} style={labelStyle}>
        {controlLabel(label, parameter)}
      </span>
      <div
        role='radiogroup'
        aria-labelledby={labelId}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          padding: 2,
          borderRadius: 8,
          border: `1px solid ${fieldLine(ink)}`,
          opacity: parameter ? 1 : 0.5,
        }}
      >
        {items.map((item, index) => {
          const selected = index === selectedIndex;
          return (
            <button
              key={item === null ? "\u0000all" : String(item)}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type='button'
              role='radio'
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              disabled={!parameter}
              onClick={() => writeParameterValue(parameter, item)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                  event.preventDefault();
                  select(index + 1);
                } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                  event.preventDefault();
                  select(index - 1);
                }
              }}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex(null)}
              style={{
                flex: "1 0 auto",
                height: 28,
                padding: "0 10px",
                borderRadius: 6,
                // Focus recolours the one 1px line.
                border: `1px solid ${
                  focusedIndex === index
                    ? selected
                      ? `color-mix(in srgb, ${ink.text} 60%, transparent)`
                      : accent
                    : "transparent"
                }`,
                background: selected ? accent : "transparent",
                color: selected ? readableOn(accent) : ink.text,
                font: "inherit",
                fontSize: 13,
                fontWeight: 500,
                cursor: parameter ? "pointer" : "default",
                outline: "none",
                whiteSpace: "nowrap",
              }}
            >
              {item === null ? "All" : String(item)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default withChartTheme(Segmented);
