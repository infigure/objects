import React from "react";

/**
 * The design a chart is drawn in: the `theme` prop every code block receives,
 * already in the file's light or dark mode. A chart never reads anything else
 * for its colours and type — no app styling, no stylesheet, no global.
 */
export type ChartTheme = {
  foreground?: string;
  muted?: string;
  accent?: string;
  background?: string;
  colors?: Record<string, string>;
  scales?: Record<string, string[]>;
  fonts?: Record<string, string>;
};

/** What a chart paints with, derived once from its theme. */
export type Ink = {
  text: string;
  muted: string;
  faint: string;
  rule: string;
  grid: string;
  context: string;
  wash: string;
  surface: string;
  accent: string;
  accentSoft: string;
  secondary: string;
  positive: string;
  negative: string;
  series: string[];
  font: string;
  /** An outline in the surface colour behind text that sits on marks. */
  halo: {
    paintOrder: "stroke";
    stroke: string;
    strokeWidth: number;
    strokeLinejoin: "round";
  };
};

const FALLBACK_FONT = "var(--font-figtree), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

const FALLBACK_SERIES = [
  "#4269d0",
  "#efb118",
  "#ff725c",
  "#6cc5b0",
  "#3ca951",
  "#ff8ab7",
  "#a463f2",
  "#97bbf5",
  "#9c6b4e",
  "#9498a0",
];

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);

export const inkOf = (theme?: ChartTheme | null): Ink => {
  const colors = theme?.colors ?? {};
  const foreground = text(theme?.foreground) ?? text(colors.foreground) ?? "#15191D";
  const muted = text(theme?.muted) ?? text(colors.muted) ?? "#64748B";
  const surface = text(theme?.background) ?? text(colors.background) ?? "#F3F4F6";
  const accent = text(theme?.accent) ?? text(colors.primary) ?? "#FFB232";
  const categorical = theme?.scales?.categorical;
  const series = Array.isArray(categorical) && categorical.length > 0 ? categorical.map(String) : FALLBACK_SERIES;
  return {
    text: foreground,
    muted,
    faint: `color-mix(in srgb, ${muted} 68%, transparent)`,
    rule: `color-mix(in srgb, ${muted} 52%, transparent)`,
    grid: `color-mix(in srgb, ${muted} 24%, transparent)`,
    context: `color-mix(in srgb, ${muted} 32%, transparent)`,
    wash: `color-mix(in srgb, ${surface} 78%, ${foreground} 4%)`,
    surface,
    accent,
    accentSoft: `color-mix(in srgb, ${accent} 16%, transparent)`,
    secondary: text(colors.secondary) ?? series[1] ?? accent,
    positive: text(colors.positive) ?? text(colors.success) ?? "#2f9e44",
    negative: text(colors.negative) ?? text(colors.danger) ?? "#e03131",
    series,
    font: text(theme?.fonts?.figtree) ?? text(theme?.fonts?.sans) ?? FALLBACK_FONT,
    halo: { paintOrder: "stroke", stroke: surface, strokeWidth: 3, strokeLinejoin: "round" },
  };
};

const InkContext = React.createContext<Ink>(inkOf(null));

/** The ink of the chart being drawn. */
export const useInk = () => React.useContext(InkContext);

type FrameSize = { width: number; height: number };

const FrameContext = React.createContext<FrameSize>({ width: 0, height: 0 });

/**
 * The size the chart was given: what a part measuring itself starts from
 * before layout, so a chart draws on its first render (and on a server)
 * rather than after its first measurement.
 */
export const useFrameSize = () => React.useContext(FrameContext);

/** Draws a chart and every part inside it in the chart's own `theme`. */
export function withChartTheme<P extends object>(Chart: React.ComponentType<P>) {
  function Themed(props: P & { theme?: ChartTheme | null; width?: number; height?: number }) {
    const { theme, width, height } = props;
    const ink = React.useMemo(() => inkOf(theme), [theme]);
    const frame = React.useMemo(
      () => ({ width: Number(width) > 0 ? Number(width) : 0, height: Number(height) > 0 ? Number(height) : 0 }),
      [width, height]
    );
    return (
      <InkContext.Provider value={ink}>
        <FrameContext.Provider value={frame}>
          <Chart {...props} />
        </FrameContext.Provider>
      </InkContext.Provider>
    );
  }
  Themed.displayName = Chart.displayName ?? Chart.name;
  return Themed;
}

/** What every chart receives besides its own settings and bindings. */
export type ChartProps = {
  data?: unknown;
  width?: number;
  height?: number;
  theme?: ChartTheme | null;
};
