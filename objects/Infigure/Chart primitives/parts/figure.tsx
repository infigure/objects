import React from "react";

import { NUMERIC } from "./core";
import { useFrameSize, useInk, type Ink } from "./theme";

/*
 * The parts every chart is drawn through: one frame, one type scale, one
 * tooltip, one legend and one control style, so a setting means the same in
 * every chart and charts placed side by side read as one system. Inline
 * styles in the chart's own theme — it runs anywhere React does.
 */

export * from "./core";
export * from "./theme";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** An element's size, kept current as it changes; until it is measured, the chart's own. */
export function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T | null>(null);
  const frame = useFrameSize();
  const [size, setSize] = React.useState(frame);
  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const next = { width: element.clientWidth, height: element.clientHeight };
      setSize((current) =>
        Math.abs(current.width - next.width) < 0.5 &&
        Math.abs(current.height - next.height) < 0.5
          ? current
          : next
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

type FigureProps = {
  title?: string;
  description?: string;
  notes?: string;
  source?: string;
  width?: number;
  height?: number;
  /** Controls that sit on the right of the header, level with the title. */
  actions?: React.ReactNode;
  /** A key or legend between the header and the chart. */
  legend?: React.ReactNode;
  /** A palette other than the theme's, for a composite chart. */
  ink?: Ink;
  children: React.ReactNode;
};

/**
 * Title, description, chart, notes and source — the order a reader needs
 * them. The chart takes whatever height the text leaves.
 */
export function Figure({
  title,
  description,
  notes,
  source,
  width,
  height,
  actions,
  legend,
  ink: inkOverride,
  children,
}: FigureProps) {
  const themeInk = useInk();
  const ink = inkOverride ?? themeInk;
  const hasHeader = Boolean(title || description || actions);
  return (
    <figure
      style={{
        width: width ?? "100%",
        height: height ?? "100%",
        margin: 0,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        fontFamily: ink.font,
        color: ink.text,
        WebkitFontSmoothing: "antialiased",
        overflow: "hidden",
      }}
    >
      {hasHeader ? (
        <header
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 16,
            marginBottom: legend ? 12 : 16,
          }}
        >
          <div style={{ flex: "1 1 auto", minWidth: 0 }}>
            {title ? (
              <h2
                style={{
                  margin: 0,
                  fontSize: 19,
                  lineHeight: 1.25,
                  fontWeight: 650,
                  letterSpacing: "-0.012em",
                  textWrap: "balance" as never,
                }}
              >
                {title}
              </h2>
            ) : null}
            {description ? (
              <p
                style={{
                  margin: title ? "6px 0 0" : 0,
                  fontSize: 14,
                  lineHeight: 1.45,
                  color: ink.muted,
                  maxWidth: 720,
                  textWrap: "pretty" as never,
                }}
              >
                {description}
              </p>
            ) : null}
          </div>
          {actions ? (
            <div
              style={{
                flex: "0 0 auto",
                display: "flex",
                gap: 8,
                alignItems: "center",
              }}
            >
              {actions}
            </div>
          ) : null}
        </header>
      ) : null}
      {legend ? <div style={{ marginBottom: 12 }}>{legend}</div> : null}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
        {children}
      </div>
      {notes || source ? (
        <figcaption
          style={{
            marginTop: 14,
            fontSize: 12,
            lineHeight: 1.45,
            color: ink.faint,
          }}
        >
          {notes ? (
            <div
              style={{
                fontStyle: "italic",
                color: ink.muted,
                marginBottom: source ? 4 : 0,
              }}
            >
              {notes}
            </div>
          ) : null}
          {source ? <div>Source: {source}</div> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A plot area that reports its own size to the chart drawn inside it. */
export function PlotArea({
  children,
  style,
  onPointerLeave,
}: {
  children: (size: { width: number; height: number }) => React.ReactNode;
  style?: React.CSSProperties;
  onPointerLeave?: () => void;
}) {
  const [ref, size] = useSize<HTMLDivElement>();
  return (
    <div
      ref={ref}
      onPointerLeave={onPointerLeave}
      style={{ position: "absolute", inset: 0, ...style }}
    >
      {size.width > 0 && size.height > 0 ? children(size) : null}
    </div>
  );
}

export type TooltipRow = {
  label: string;
  value: string;
  color?: string;
  mark?: "dot" | "line" | "square";
  strong?: boolean;
};

/**
 * One tooltip for every chart: a heading, then label–value rows with the
 * series' own mark. Positioned beside the pointer and flipped to stay inside
 * the plot, in the chart's theme.
 */
export function Tooltip({
  x,
  y,
  bounds,
  title,
  rows = [],
  footer,
  ink: inkOverride,
}: {
  x: number;
  y: number;
  bounds: { width: number; height: number };
  title?: string;
  rows?: TooltipRow[];
  footer?: string;
  ink?: Ink;
}) {
  const themeInk = useInk();
  const ink = inkOverride ?? themeInk;
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [box, setBox] = React.useState({ width: 180, height: 60 });
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const next = { width: element.offsetWidth, height: element.offsetHeight };
    if (next.width !== box.width || next.height !== box.height) setBox(next);
  });
  const gap = 14;
  const left =
    x + gap + box.width > bounds.width
      ? Math.max(0, x - gap - box.width)
      : x + gap;
  const top = Math.min(
    Math.max(0, y - box.height / 2),
    Math.max(0, bounds.height - box.height)
  );
  return (
    <div
      ref={ref}
      role='status'
      style={{
        position: "absolute",
        left,
        top,
        zIndex: 10,
        pointerEvents: "none",
        minWidth: 132,
        maxWidth: 260,
        padding: "8px 10px",
        borderRadius: 8,
        background: ink.surface,
        boxShadow: `0 0 0 1px ${ink.rule}, 0 6px 20px rgba(16,24,40,0.10)`,
        fontFamily: ink.font,
        fontSize: 12,
        lineHeight: 1.4,
        color: ink.text,
        transition: "left 60ms linear, top 60ms linear",
      }}
    >
      {title ? (
        <div style={{ fontWeight: 600, marginBottom: rows.length ? 5 : 0 }}>
          {title}
        </div>
      ) : null}
      {rows.map((row, index) => (
        <div
          key={`${row.label}-${index}`}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginTop: index ? 2 : 0,
          }}
        >
          {row.color ? (
            <Mark color={row.color} kind={row.mark ?? "dot"} />
          ) : null}
          <span
            style={{
              flex: "1 1 auto",
              color: row.strong ? ink.text : ink.muted,
              fontWeight: row.strong ? 600 : 400,
            }}
          >
            {row.label}
          </span>
          <span style={{ ...NUMERIC, fontWeight: 600, paddingLeft: 12 }}>
            {row.value}
          </span>
        </div>
      ))}
      {footer ? (
        <div style={{ marginTop: 6, color: ink.faint }}>{footer}</div>
      ) : null}
    </div>
  );
}

export function Mark({
  color,
  kind = "dot",
}: {
  color: string;
  kind?: "dot" | "line" | "square";
}) {
  const shape: React.CSSProperties =
    kind === "line"
      ? { width: 12, height: 2, borderRadius: 1 }
      : kind === "square"
        ? { width: 10, height: 10, borderRadius: 2 }
        : { width: 8, height: 8, borderRadius: 999 };
  return (
    <span
      aria-hidden
      style={{
        flex: "0 0 auto",
        display: "inline-block",
        background: color,
        ...shape,
      }}
    />
  );
}

/** A key: each series' mark and name, optionally toggled by clicking. */
export function Legend({
  items,
  onToggle,
  onHover,
}: {
  items: Array<{
    id: string;
    label: string;
    color: string;
    mark?: "dot" | "line" | "square";
    active?: boolean;
  }>;
  onToggle?: (id: string) => void;
  onHover?: (id: string | null) => void;
}) {
  const INK = useInk();
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        columnGap: 16,
        rowGap: 6,
        fontSize: 12.5,
        color: INK.muted,
      }}
    >
      {items.map((item) => {
        const inactive = item.active === false;
        const content = (
          <>
            <Mark
              color={inactive ? INK.context : item.color}
              kind={item.mark ?? "square"}
            />
            <span style={{ color: inactive ? INK.faint : INK.muted }}>
              {item.label}
            </span>
          </>
        );
        const style: React.CSSProperties = {
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          lineHeight: 1.3,
        };
        return onToggle ? (
          <button
            key={item.id}
            type='button'
            aria-pressed={!inactive}
            onClick={() => onToggle(item.id)}
            onPointerEnter={() => onHover?.(item.id)}
            onPointerLeave={() => onHover?.(null)}
            style={{
              ...style,
              padding: 0,
              border: 0,
              background: "none",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            {content}
          </button>
        ) : (
          <span key={item.id} style={style}>
            {content}
          </span>
        );
      })}
    </div>
  );
}

/** A segmented control: a quiet track with the chosen option raised. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label?: string;
}) {
  const INK = useInk();
  return (
    <div
      role='radiogroup'
      aria-label={label}
      style={{
        display: "inline-flex",
        padding: 2,
        borderRadius: 8,
        background: INK.wash,
        fontFamily: INK.font,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            style={{
              border: 0,
              margin: 0,
              padding: "4px 10px",
              borderRadius: 6,
              font: "inherit",
              fontSize: 12.5,
              lineHeight: "18px",
              fontWeight: selected ? 600 : 500,
              color: selected ? INK.text : INK.muted,
              background: selected ? INK.surface : "transparent",
              boxShadow: selected
                ? "0 0 0 1px rgba(16,24,40,0.06), 0 1px 2px rgba(16,24,40,0.08)"
                : "none",
              cursor: "pointer",
              whiteSpace: "nowrap",
              transition: "background 120ms ease, color 120ms ease",
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** A native select dressed to match the segmented control. */
export function Select<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  const INK = useInk();
  return (
    <select
      aria-label={label}
      value={String(value)}
      onChange={(event) => {
        const match = options.find(
          (option) => String(option.value) === event.target.value
        );
        if (match) onChange(match.value);
      }}
      style={{
        appearance: "none",
        border: 0,
        borderRadius: 8,
        background: `${INK.wash} url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%235c636e' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 9px center`,
        padding: "5px 26px 5px 10px",
        font: "inherit",
        fontFamily: INK.font,
        fontSize: 12.5,
        fontWeight: 600,
        lineHeight: "18px",
        color: INK.text,
        cursor: "pointer",
        ...NUMERIC,
      }}
    >
      {options.map((option) => (
        <option key={String(option.value)} value={String(option.value)}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** What a chart draws before it has rows to draw. */
export function Empty({
  width,
  height,
  children = "Connect data rows to render this chart.",
}: {
  width?: number;
  height?: number;
  children?: React.ReactNode;
}) {
  const ink = useInk();
  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        width: width ?? "100%",
        height: height ?? "100%",
        minHeight: Math.min(160, height ?? 160),
        color: ink.muted,
        fontFamily: ink.font,
        fontSize: 13,
        textAlign: "center",
      }}
    >
      {children}
    </div>
  );
}
