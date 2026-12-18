import React from "react";
import { Popover } from "@base-ui/react/popover";
import { Tooltip } from "@base-ui/react/tooltip";
import { fieldLine, labelStyle, useInk, type Ink } from "./field";

const triggerStyle = (ink: Ink): React.CSSProperties => ({
  border: `1px solid ${fieldLine(ink)}`, borderRadius: 7, background: ink.surface, color: ink.text,
  padding: "6px 12px", minHeight: 32, font: "inherit", fontSize: 14, cursor: "pointer",
});
const popupStyle = (ink: Ink): React.CSSProperties => ({
  border: `1px solid ${ink.rule}`, borderRadius: 8, padding: 12, background: ink.surface,
  color: ink.text, fontFamily: ink.font, fontSize: 13, lineHeight: 1.5,
  maxWidth: 300, overflowWrap: "anywhere", boxShadow: "0 8px 24px #0002",
});

export function TooltipControl({ label = "Help", message = "More information." }: { label?: string; message?: string }) {
  const ink = useInk();
  return <Tooltip.Root>
    <Tooltip.Trigger style={triggerStyle(ink)}>{label}</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner sideOffset={6} style={{ zIndex: 10000 }}>
        <Tooltip.Popup style={popupStyle(ink)}>{message}</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>;
}

export function PopoverControl({ label = "Details", title = "Details", message = "" }: {
  label?: string; title?: string; message?: string;
}) {
  const ink = useInk();
  return <Popover.Root>
    <Popover.Trigger style={triggerStyle(ink)}>{label}</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner sideOffset={6} align="start" style={{ zIndex: 10000 }}>
        <Popover.Popup style={{ ...popupStyle(ink), display: "grid", gap: 8 }}>
          <Popover.Title style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>{title}</Popover.Title>
          {message && <Popover.Description style={{ margin: 0, color: ink.muted }}>{message}</Popover.Description>}
          <Popover.Close style={{ ...triggerStyle(ink), ...labelStyle, justifySelf: "end", minHeight: 26 }}>Close</Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>;
}
