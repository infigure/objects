import React from "react";
import { readText, toRows, useInk, withChartTheme, type ChartProps } from "../Chart primitives/parts/figure";

// A note beside a chart: a kicker, a title and a sentence or two, from the
// bound row's `kicker`, `title` and `body`, or from the settings.

type CalloutProps = ChartProps & {
  kicker?: string;
  title?: string;
  body?: string;
  accent?: string;
  align?: "start" | "center";
  kickerSize?: number;
  titleSize?: number;
  bodySize?: number;
  gap?: number;
  padding?: number;
  /** A rule down the leading edge, in the accent colour. */
  rule?: boolean;
};

function Callout({
  data,
  kicker = "",
  title = "",
  body = "",
  accent = "",
  align = "start",
  kickerSize = 12,
  titleSize = 18,
  bodySize = 14,
  gap = 8,
  padding = 16,
  rule = false,
}: CalloutProps) {
  const ink = useInk();
  const row = toRows(data)[0] ?? {};
  const kickerText = kicker || readText(row.kicker ?? row.badge, "");
  const titleText = title || readText(row.title ?? row.label, "");
  const bodyText = body || readText(row.body ?? row.caption ?? row.detail, "");
  const color = accent || ink.accent;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        padding: Math.max(0, padding),
        paddingLeft: rule ? Math.max(0, padding) + 4 : Math.max(0, padding),
        borderLeft: rule ? `1px solid ${color}` : undefined,
        display: "flex",
        flexDirection: "column",
        gap,
        textAlign: align === "center" ? "center" : "left",
        alignItems: align === "center" ? "center" : "stretch",
        fontFamily: ink.font,
        overflow: "hidden",
      }}
    >
      {kickerText ? <div style={{ fontSize: kickerSize, fontWeight: 600, lineHeight: 1.3, color }}>{kickerText}</div> : null}
      {titleText ? (
        <div style={{ fontSize: titleSize, fontWeight: 650, lineHeight: 1.25, letterSpacing: "-0.01em", color: ink.text, textWrap: "balance" as never }}>
          {titleText}
        </div>
      ) : null}
      {bodyText ? <div style={{ fontSize: bodySize, lineHeight: 1.5, color: ink.muted, textWrap: "pretty" as never }}>{bodyText}</div> : null}
    </div>
  );
}

export default withChartTheme(Callout);
