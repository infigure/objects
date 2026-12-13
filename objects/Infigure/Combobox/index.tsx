"use client";

import React from "react";
import { controlColumn, controlLabel, fieldLine, labelStyle, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { useInk, withChartTheme } from "../Chart primitives/parts/theme";

type ComboboxProps = {
  parameter?: Parameter;
  width?: number;
  height?: number;
  label?: string;
  accentColor?: string;
};

type Item = string | number | boolean | null;

const textOf = (item: Item) => (item === null ? "All" : String(item));

/**
 * A searchable list of the parameter's values. Typing narrows it; the list
 * opens below the field, in the block, so nothing clips it.
 */
function Combobox({ parameter, width, label = "", accentColor }: ComboboxProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const id = React.useId();
  const listId = `${id}-list`;
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const rawValue: unknown = parameter?.value;
  const value: Item =
    rawValue === null ||
    typeof rawValue === "string" ||
    typeof rawValue === "number" ||
    typeof rawValue === "boolean"
      ? rawValue
      : null;

  const items = React.useMemo(() => {
    const all: Item[] = [null, ...(parameter?.options ?? [])];
    const term = query.trim().toLocaleLowerCase();
    return term ? all.filter((item) => textOf(item).toLocaleLowerCase().includes(term)) : all;
  }, [parameter?.options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const choose = (item: Item) => {
    writeParameterValue(parameter, item);
    close();
  };
  const line = fieldLine(ink);

  return (
    <div style={controlColumn(ink, width)}>
      <label htmlFor={id} style={labelStyle}>
        {controlLabel(label, parameter)}
      </label>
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
          role='combobox'
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete='list'
          autoComplete='off'
          disabled={!parameter}
          value={open ? query : textOf(value)}
          placeholder={textOf(value)}
          onFocus={() => {
            setOpen(true);
            setActive(0);
          }}
          onBlur={close}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, items.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && open && items[active] !== undefined) {
              event.preventDefault();
              choose(items[active]);
              event.currentTarget.blur();
            } else if (event.key === "Escape") {
              close();
              event.currentTarget.blur();
            }
          }}
          style={{
            width: "100%",
            height: 36,
            boxSizing: "border-box",
            padding: "0 12px 0 32px",
            borderRadius: 6,
            border: `1px solid ${open ? accent : line}`,
            background: "transparent",
            color: "inherit",
            font: "inherit",
            fontSize: 14,
            outline: "none",
            opacity: parameter ? 1 : 0.5,
          }}
        />
      </div>
      {open ? (
        <div
          id={listId}
          role='listbox'
          style={{
            maxHeight: 216,
            overflowY: "auto",
            padding: 4,
            borderRadius: 6,
            border: `1px solid ${line}`,
            background: ink.surface,
          }}
        >
          {items.length === 0 ? (
            <div style={{ padding: "6px 8px", fontSize: 13, color: ink.muted }}>No results</div>
          ) : (
            items.map((item, index) => {
              const selected = item === null ? value === null : value !== null && String(item) === String(value);
              return (
                <div
                  key={item === null ? "\u0000all" : String(item)}
                  role='option'
                  aria-selected={selected}
                  // Keeps focus in the field, so choosing does not close first.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(item)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    height: 32,
                    padding: "0 8px",
                    borderRadius: 4,
                    fontSize: 14,
                    cursor: "pointer",
                    background: index === active ? `color-mix(in srgb, ${ink.text} 6%, transparent)` : "transparent",
                  }}
                >
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {textOf(item)}
                  </span>
                  {selected ? (
                    <svg
                      aria-hidden='true'
                      width='16'
                      height='16'
                      viewBox='0 0 24 24'
                      fill='none'
                      stroke='currentColor'
                      strokeWidth='2'
                      strokeLinecap='round'
                      strokeLinejoin='round'
                    >
                      <path d='M20 6 9 17l-5-5' />
                    </svg>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}

export default withChartTheme(Combobox);
