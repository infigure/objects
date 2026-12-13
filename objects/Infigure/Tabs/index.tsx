import React from "react";
import { Tabs } from "@base-ui/react/tabs";

/** Reusable UI source for analytical compositions. */
export function AnalyticsTabs({
  tabs,
  defaultValue,
}: {
  tabs: { value: string; label: string; content: React.ReactNode }[];
  defaultValue?: string;
}) {
  return (
    <Tabs.Root defaultValue={defaultValue ?? tabs[0]?.value} style={{ width: "100%", height: "100%" }}>
      <Tabs.List aria-label="Analysis views" style={{ display: "flex", gap: 4, borderBottom: "1px solid currentColor", paddingBottom: 8 }}>
        {tabs.map((tab) => (
          <Tabs.Tab key={tab.value} value={tab.value} style={{ padding: "6px 12px", borderRadius: 6, cursor: "pointer" }}>
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel key={tab.value} value={tab.value} style={{ width: "100%", height: "calc(100% - 48px)", paddingTop: 12 }}>
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
