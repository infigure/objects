import React from "react";
import { AnalyticsTabs } from "../Tabs/index";
import BarChart from "../Bar chart/index";

/** A composable analytical block: UI source and chart source stay separately editable. */
export default function ChartPanel({
  data,
  title = "Category comparison",
  description = "Compare values across categories.",
  width = 640,
  height = 360,
}: {
  data?: Record<string, unknown>[];
  title?: string;
  description?: string;
  width?: number;
  height?: number;
}) {
  return (
    <section style={{ width: "100%", height: "100%", padding: 16, border: "1px solid currentColor", borderRadius: 12, boxSizing: "border-box" }}>
      <h2 style={{ margin: 0, fontSize: 18, lineHeight: 1.3 }}>{title}</h2>
      <AnalyticsTabs tabs={[
        { value: "chart", label: "Chart", content: <BarChart data={data} width={Math.max(1, width - 32)} height={Math.max(1, height - 112)} /> },
        { value: "about", label: "About", content: <p style={{ margin: 0, lineHeight: 1.5 }}>{description}</p> },
      ]} />
    </section>
  );
}
