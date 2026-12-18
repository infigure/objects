import React from "react";
import { Progress } from "@base-ui/react/progress";
import { controlColumn, fieldLine, labelStyle, useInk } from "./field";

type DisplayProps = { width?: number; label?: string; tone?: string };
const toneColor = (tone: string | undefined, ink: ReturnType<typeof useInk>) =>
  tone === "success" ? ink.positive : tone === "danger" ? ink.negative :
    tone === "neutral" ? ink.muted : ink.accent;

export function Badge({ label = "Label", value, tone = "neutral" }: DisplayProps & { value?: unknown }) {
  const ink = useInk();
  const color = toneColor(tone, ink);
  const text = typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : label;
  if (!text) return null;
  return <span style={{ display: "inline-flex", alignItems: "center", maxWidth: "100%", boxSizing: "border-box",
    padding: "3px 8px", borderRadius: 999, fontSize: 12, fontWeight: 600, lineHeight: "16px",
    fontFamily: ink.font, color: ink.text, background: `color-mix(in srgb, ${color} 18%, ${ink.surface})`,
    border: `1px solid color-mix(in srgb, ${color} 35%, transparent)` }}>{text}</span>;
}

export function Alert({ width, label = "Notice", message = "", tone = "neutral" }: DisplayProps & { message?: string }) {
  const ink = useInk();
  const color = toneColor(tone, ink);
  return <div role="note" style={{ ...controlColumn(ink, width, 0), boxSizing: "border-box",
    flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 8,
    border: `1px solid ${fieldLine(ink)}`, background: `color-mix(in srgb, ${color} 8%, ${ink.surface})` }}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth="1.6" style={{ flexShrink: 0 }}>
      <circle cx="10" cy="10" r="8" /><path d="M10 9v5M10 6v1" strokeLinecap="round" />
    </svg>
    <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
      {label && <div style={{ fontSize: 14, fontWeight: 600, lineHeight: "20px" }}>{label}</div>}
      {message && <div style={{ fontSize: 13, lineHeight: "19px", marginTop: label ? 3 : 0 }}>{message}</div>}
    </div>
  </div>;
}

export function ProgressIndicator({ width, label = "Progress", value, max = 100, accentColor }: {
  width?: number; label?: string; value?: unknown; max?: number; accentColor?: string;
}) {
  const ink = useInk();
  const upper = Number.isFinite(max) && max > 0 ? max : 100;
  const progress = typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(upper, value)) : null;
  return <Progress.Root value={progress} max={upper} style={controlColumn(ink, width)}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
      <Progress.Label style={labelStyle}>{label}</Progress.Label>
      <Progress.Value style={{ ...labelStyle, color: ink.muted, fontVariantNumeric: "tabular-nums" }} />
    </div>
    <Progress.Track style={{ width: "100%", height: 6, borderRadius: 999, overflow: "hidden", background: ink.grid }}>
      <Progress.Indicator style={{ height: "100%", borderRadius: 999, background: accentColor || ink.accent }} />
    </Progress.Track>
  </Progress.Root>;
}
