"use client";

import React from "react";
import { controlColumn, controlLabel, fieldLine, labelStyle, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

type SearchProps = {
  parameter?: Parameter;
  width?: number;
  height?: number;
  label?: string;
  placeholder?: string;
  showLabel?: boolean;
  accentColor?: string;
};

/**
 * A text field that sets its parameter to what is typed; empty is All. Bind it
 * to a parameter with no values of its own, which takes any text, and read it
 * in SQL as `$name IS NULL OR column ILIKE '%' || $name || '%'`.
 */
function Search({ parameter, width, label = "", placeholder = "Search", showLabel = false, accentColor }: SearchProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const id = React.useId();
  const [focused, setFocused] = React.useState(false);
  const current = parameter?.value === null || parameter?.value === undefined ? "" : String(parameter.value);
  const [text, setText] = React.useState(current);
  React.useEffect(() => setText(current), [current]);

  return (
    <div style={controlColumn(ink, width)}>
      {showLabel ? (
        <label htmlFor={id} style={labelStyle}>
          {controlLabel(label, parameter)}
        </label>
      ) : null}
      <div style={{ position: "relative" }}>
        <svg
          aria-hidden='true'
          width='16'
          height='16'
          viewBox='0 0 24 24'
          fill='none'
          stroke={ink.muted}
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
          style={{ position: "absolute", left: 10, top: 10, pointerEvents: "none" }}
        >
          <circle cx='11' cy='11' r='7' />
          <path d='m20 20-3.5-3.5' />
        </svg>
        <input
          id={id}
          type='search'
          value={text}
          disabled={!parameter}
          placeholder={placeholder}
          aria-label={showLabel ? undefined : controlLabel(label, parameter)}
          onChange={(event) => {
            setText(event.target.value);
            writeParameterValue(parameter, event.target.value.trim() ? event.target.value : null);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: "100%",
            height: 36,
            boxSizing: "border-box",
            padding: "0 12px 0 32px",
            borderRadius: 6,
            border: `1px solid ${focused ? accent : fieldLine(ink)}`,
            background: "transparent",
            color: "inherit",
            font: "inherit",
            fontSize: 14,
            outline: "none",
            opacity: parameter ? 1 : 0.5,
          }}
        />
      </div>
    </div>
  );
}

export default withChartTheme(Search);
