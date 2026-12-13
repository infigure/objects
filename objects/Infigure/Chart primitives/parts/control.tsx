import React from "react";

import { useInk, type Ink } from "./theme";

/**
 * A parameter as a control receives it (`docs/parameters.md`): its value
 * (null is All), the values it may take, and a setter that ignores a value
 * not among them. A parameter with no values takes any value.
 */
export type ParameterScalar = string | number | boolean;
export type ParameterValue = ParameterScalar | ParameterScalar[] | null;
export type DateRangeValue = [string, string];
export type Parameter = {
  name: string;
  value: ParameterValue;
  options: ReadonlyArray<ParameterScalar>;
  setValue: (value: ParameterValue) => void;
  hasDomain?: boolean;
};
export type ParameterControlProps = {
  parameter?: Parameter;
  width?: number;
  height?: number;
  label?: string;
  accentColor?: string;
};

/** The parameter's name as a label: `sales_region` reads "Sales region". */
export const labelOf = (name: string) => {
  const words = name.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** The control's label: its own, else its parameter's name, else "Parameter". */
export const controlLabel = (label: string | undefined, parameter: Parameter | undefined) =>
  label?.trim() ? label : labelOf(parameter?.name ?? "Parameter");

/** The one 1px line round a field, in the foreground at low strength. */
export const fieldLine = (ink: Ink) => `color-mix(in srgb, ${ink.text} 15%, transparent)`;

/** Text that reads on a colour: dark on a light fill, white on a dark one. */
export const readableOn = (color: string) => {
  const hex = /^#([0-9a-f]{6})$/i.exec(color.trim())?.[1];
  if (!hex) return "#ffffff";
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? "#0a0a0a" : "#ffffff";
};

/** The column every control lays out in: its label, then the control, filling the block's width. */
export const controlColumn = (ink: Ink, width: number | undefined, gap = 6): React.CSSProperties => ({
  display: "flex",
  flexDirection: "column",
  gap,
  width: Number(width) > 0 ? Number(width) : "100%",
  boxSizing: "border-box",
  color: ink.text,
  fontFamily: ink.font,
});

export const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 500, lineHeight: "16px" };


/** Shared, theme-aware field styling for parameter controls. */
export const controlFieldStyle = (ink: Ink, accent: string, focused = false): React.CSSProperties => ({
  width: "100%", minHeight: 36, boxSizing: "border-box",
  border: `1px solid ${focused ? accent : fieldLine(ink)}`, borderRadius: 6,
  padding: "0 10px", background: ink.surface, color: ink.text,
  font: "inherit", fontSize: 14, outline: "none",
});

export const writeParameterValue = (parameter: Parameter | undefined, value: ParameterValue): boolean => {
  if (!parameter) return false;
  parameter.setValue(value);
  return true;
};

/** Shared boolean toggle action; domain-bound toggles require both boolean values. */
export function BooleanToggleControl({ parameter, width, label = "", accentColor }: ParameterControlProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const id = React.useId();
  const hasDomain = parameter?.hasDomain ?? Boolean(parameter?.options.length);
  const booleanDomain = parameter?.options.filter((option) => typeof option === "boolean") ?? [];
  const validDomain = !hasDomain || (booleanDomain.includes(true) && booleanDomain.includes(false));
  const enabled = Boolean(parameter && validDomain);
  const checked = parameter?.value === true;
  return (
    <div style={controlColumn(ink, width, 4)}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <label id={id} htmlFor={id + "-switch"} style={labelStyle}>{controlLabel(label, parameter)}</label>
        <button id={id + "-switch"} type="button" role="switch" aria-checked={checked} aria-labelledby={id}
          disabled={!enabled} onClick={() => writeParameterValue(parameter, !checked)}
          style={{ width: 36, height: 21, padding: 2, border: 0, borderRadius: 999,
            background: checked ? accent : `color-mix(in srgb, ${ink.text} 24%, ${ink.surface})`,
            display: "flex", alignItems: "center", justifyContent: checked ? "flex-end" : "flex-start",
            cursor: enabled ? "pointer" : "default", opacity: enabled ? 1 : 0.55, transition: "background 120ms ease" }}>
          <span aria-hidden="true" style={{ width: 17, height: 17, borderRadius: "50%",
            background: readableOn(checked ? accent : ink.surface), boxShadow: "0 1px 2px rgba(0,0,0,.18)" }} />
        </button>
      </div>
      {!validDomain ? <div style={{ color: ink.muted, fontSize: 11 }}>Use a boolean parameter with both values.</div> : null}
    </div>
  );
}
/** Shared parameter action button: empty value clears; a domain value keeps its source type. */
export function ButtonParameterControl({ parameter, width, height, label = "", value = "", accentColor }: ParameterControlProps & { value?: string }) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const [focused, setFocused] = React.useState(false);
  const hasDomain = parameter?.hasDomain ?? Boolean(parameter?.options.length);
  const option = parameter?.options.find((candidate) => String(candidate) === value);
  const valid = Boolean(parameter && (value === "" || !hasDomain || option !== undefined));
  const nextValue: ParameterValue = value === "" ? null : hasDomain ? option ?? null : value;
  const buttonLabel = label.trim() || (value === "" ? "Clear" : `Set ${value}`);
  return (
    <div style={{ ...controlColumn(ink, width, 4), position: "relative" }}>
      <button type="button" disabled={!valid} onClick={() => writeParameterValue(parameter, nextValue)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ ...controlFieldStyle(ink, accent, focused), minHeight: Number(height) > 0 ? Number(height) : 36,
          padding: "0 12px", background: accent, color: readableOn(accent), fontWeight: 550,
          cursor: valid ? "pointer" : "default", opacity: valid ? 1 : 0.55 }}>
        {buttonLabel}
      </button>
      {parameter && !valid ? <div style={{ color: ink.muted, fontSize: 11 }}>Choose a value in this parameter’s domain.</div> : null}
    </div>
  );
}

/** Shared multi-value action: null means All; [] means no values. */
export function MultiSelectControl({ parameter, width, label = "", accentColor }: ParameterControlProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const root = React.useRef<HTMLDivElement | null>(null);
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);
  const options = parameter?.options ?? [];
  const value = parameter?.value;
  const selected = Array.isArray(value) ? value : value == null ? [] : [value];
  const enabled = Boolean(parameter && options.length);
  const same = (a: unknown, b: unknown) => String(a) === String(b);
  const visible = options.filter(option => String(option).toLowerCase().includes(query.trim().toLowerCase()));
  const summary = !parameter ? "Bind a parameter" : !options.length ? "No values available"
    : value == null ? "All values" : selected.length ? `${selected.length} selected` : "No values";
  const toggle = (option: ParameterScalar) => {
    if (!parameter) return;
    const current = value == null ? [...options] : selected;
    const next = current.some(item => same(item, option))
      ? current.filter(item => !same(item, option))
      : [...current, option];
    const normalized = options.filter(item => next.some(candidate => same(candidate, item)));
    writeParameterValue(parameter, normalized.length === options.length ? null : normalized);
  };
  return (
    <div ref={root} onBlur={event => { if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false); }}
      onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
      style={{ ...controlColumn(ink, width), position: "relative" }}>
      <label htmlFor={id} style={labelStyle}>{controlLabel(label, parameter)}</label>
      <button id={id} type="button" disabled={!enabled} aria-haspopup="listbox" aria-expanded={open}
        aria-controls={`${id}-options`} onClick={() => setOpen(shown => !shown)}
        style={{ ...controlFieldStyle(ink, accent, open), display: "flex", alignItems: "center",
          justifyContent: "space-between", gap: 8, textAlign: "left", cursor: enabled ? "pointer" : "default", opacity: enabled ? 1 : 0.55 }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{summary}</span>
        <span aria-hidden="true" style={{ color: ink.muted }}>⌄</span>
      </button>
      {open && enabled ? <div id={`${id}-options`} role="listbox" aria-label={controlLabel(label, parameter)} aria-multiselectable="true"
        style={{ position: "absolute", zIndex: 20, top: "calc(100% + 4px)", left: 0, width: "100%", minWidth: 220,
          boxSizing: "border-box", padding: 6, border: `1px solid ${fieldLine(ink)}`, borderRadius: 8,
          background: ink.surface, boxShadow: "0 8px 24px rgba(0,0,0,.16)" }}>
        <input type="search" value={query} placeholder="Find a value" aria-label="Find a value"
          onChange={event => setQuery(event.target.value)} style={{ ...controlFieldStyle(ink, accent), minHeight: 32, marginBottom: 6 }} />
        <div style={{ display: "flex", gap: 8, padding: "0 4px 5px" }}>
          <button type="button" onClick={() => writeParameterValue(parameter, null)} style={{ border: 0, padding: 3, background: "transparent", color: accent, font: "inherit", fontSize: 12, cursor: "pointer" }}>Select all</button>
          <button type="button" onClick={() => writeParameterValue(parameter, [])} style={{ border: 0, padding: 3, background: "transparent", color: ink.muted, font: "inherit", fontSize: 12, cursor: "pointer" }}>Clear</button>
        </div>
        <div style={{ maxHeight: 192, overflowY: "auto" }}>
          {visible.length === 0 ? <div style={{ padding: 8, color: ink.muted, fontSize: 13 }}>No matching values</div> :
            visible.map(option => {
              const checked = value == null || selected.some(item => same(item, option));
              return <button key={`${typeof option}:${String(option)}`} type="button" role="option" aria-selected={checked}
                onClick={() => toggle(option)} style={{ width: "100%", minHeight: 32, display: "flex", alignItems: "center", gap: 8,
                  border: 0, borderRadius: 5, padding: "5px 7px", background: "transparent", color: ink.text,
                  font: "inherit", fontSize: 13, textAlign: "left", cursor: "pointer" }}>
                <span aria-hidden="true" style={{ width: 14, height: 14, display: "grid", placeItems: "center", flex: "none",
                  border: `1px solid ${checked ? accent : fieldLine(ink)}`, borderRadius: 4, background: checked ? accent : "transparent",
                  color: ink.surface, fontSize: 11 }}>{checked ? "✓" : ""}</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{String(option)}</span>
              </button>;
            })}
        </div>
      </div> : null}
    </div>
  );
}

/** Two-ended inclusive ISO-date filter. Bind a parameter without a domain. */
export function DateRangeControl({ parameter, width, label = "", accentColor }: ParameterControlProps) {
  const ink = useInk();
  const accent = accentColor || ink.accent;
  const value = parameter?.value;
  const committed = Array.isArray(value) && value.length === 2 &&
    value.every(part => typeof part === "string" && /^\d{4}-\d{2}-\d{2}$/.test(part))
    ? [value[0] as string, value[1] as string] as DateRangeValue : null;
  const key = committed?.join("|") ?? "";
  const [draft, setDraft] = React.useState<DateRangeValue>(committed ?? ["", ""]);
  const [focus, setFocus] = React.useState<"start" | "end" | null>(null);
  const lastCommitted = React.useRef<string | null>(null);
  const hasDomain = parameter?.hasDomain ?? Boolean(parameter?.options.length);
  React.useEffect(() => {
    if (committed) { setDraft(committed); lastCommitted.current = key; }
    else if (lastCommitted.current !== null) { setDraft(["", ""]); lastCommitted.current = null; }
  }, [key]);
  const update = (edge: 0 | 1, part: string) => {
    if (!part) { setDraft(["", ""]); writeParameterValue(parameter, null); lastCommitted.current = null; return; }
    const next: DateRangeValue = [...draft] as DateRangeValue;
    next[edge] = part;
    setDraft(next);
    if (!next[0] || !next[1]) { writeParameterValue(parameter, null); return; }
    const range: DateRangeValue = next[0] <= next[1] ? next : [next[1], next[0]];
    setDraft(range); writeParameterValue(parameter, range); lastCommitted.current = range.join("|");
  };
  const disabled = !parameter || hasDomain;
  const inputStyle = (edge: "start" | "end"): React.CSSProperties => ({
    ...controlFieldStyle(ink, accent, focus === edge), minWidth: 0, padding: "0 7px", fontSize: 12, opacity: disabled ? 0.55 : 1,
  });
  return <div style={controlColumn(ink, width)}>
    <label style={labelStyle}>{controlLabel(label, parameter)}</label>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {(["start", "end"] as const).map((edge, index) => <label key={edge} style={{ display: "grid", gap: 3, minWidth: 0, color: ink.muted, fontSize: 11 }}>
        <span>{edge === "start" ? "From" : "To"}</span>
        <input type="date" aria-label={`${controlLabel(label, parameter)} ${edge === "start" ? "from" : "to"}`}
          value={draft[index]} disabled={disabled} onChange={event => update(index as 0 | 1, event.target.value)}
          onFocus={() => setFocus(edge)} onBlur={() => setFocus(null)} style={inputStyle(edge)} />
      </label>)}
    </div>
    {disabled ? <div style={{ color: ink.muted, fontSize: 11 }}>
      {!parameter ? "Bind a parameter to use this control." : "Use a parameter without a value domain."}
    </div> : null}
  </div>;
}
