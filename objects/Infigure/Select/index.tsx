"use client";

import React from "react";
import { controlColumn, controlLabel, fieldLine, labelStyle, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

/** The All option's value; no column value is spelled like this. */
const ALL = "\u0000all";

type SelectProps = {
  parameter?: Parameter;
  width?: number;
  height?: number;
  label?: string;
  accentColor?: string;
};

/** A native select of the parameter's values, All first. */
function Select({ parameter, width, label = "", accentColor }: SelectProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const id = React.useId();
  const [focused, setFocused] = React.useState(false);
  const options = parameter?.options ?? [];
  const value = parameter?.value;

  return (
    <div style={controlColumn(ink, width)}>
      <label htmlFor={id} style={labelStyle}>
        {controlLabel(label, parameter)}
      </label>
      <div style={{ position: "relative" }}>
        <select
          id={id}
          disabled={!parameter}
          value={value === null || value === undefined ? ALL : String(value)}
          onChange={(event) => {
            const chosen = event.target.value;
            writeParameterValue(parameter, chosen === ALL ? null : (options.find((option) => String(option) === chosen) ?? chosen));
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            appearance: "none",
            WebkitAppearance: "none",
            width: "100%",
            height: 36,
            padding: "0 32px 0 12px",
            borderRadius: 6,
            border: `1px solid ${focused ? accent : fieldLine(ink)}`,
            background: "transparent",
            color: "inherit",
            font: "inherit",
            fontSize: 14,
            outline: "none",
            cursor: parameter ? "pointer" : "default",
            opacity: parameter ? 1 : 0.5,
          }}
        >
          <option value={ALL}>All</option>
          {options.map((option) => (
            <option key={String(option)} value={String(option)}>
              {String(option)}
            </option>
          ))}
        </select>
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
          style={{ position: "absolute", right: 10, top: 10, pointerEvents: "none" }}
        >
          <path d='m6 9 6 6 6-6' />
        </svg>
      </div>
    </div>
  );
}

export default withChartTheme(Select);
