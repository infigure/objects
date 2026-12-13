import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

function HeatmapTable({
  data,
  width,
  height,
  unit = "%",
  lowColor = "#fff0eb",
  highColor = "#a10f79",
}: {
  data?: unknown;
  width?: number;
  height?: number;
  unit?: string;
  lowColor?: string;
  highColor?: string;
}) {
  const INK = useInk();
  const rows = toRows(data)
    .map((row) => ({
      label: toText(row.label),
      x: toNumber(row.x),
      y: toNumber(row.y),
    }))
    .filter(
      (row) => row.label && Number.isFinite(row.x) && Number.isFinite(row.y)
    );
  const columns = Array.from(new Set(rows.map((row) => row.x))).sort(
    (a, b) => a - b
  );
  const labels = Array.from(new Set(rows.map((row) => row.label)));
  const values = rows.map((row) => row.y);
  const min = d3.min(values) ?? 0;
  const max = d3.max(values) ?? 1;
  const color = d3
    .scaleSequential(d3.interpolateRgb(lowColor, highColor))
    .domain([min, max]);
  const byKey = new Map(rows.map((row) => [row.label + "|" + row.x, row.y]));
  const format = d3.format(",.1~f");
  return (
    <div
      role='region'
      aria-label='Interactive heatmap table'
      tabIndex={0}
      style={{
        position: "relative",
        width: width ?? "100%",
        height: height ?? "100%",
        overflow: "auto",
        fontFamily: INK.font,
      }}
    >
      <table
        style={{
          width: "max-content",
          minWidth: 650,
          borderCollapse: "separate",
          borderSpacing: 0,
          fontSize: 13,
        }}
      >
        <thead>
          <tr>
            <th
              scope='col'
              style={{
                padding: "9px 12px",
                position: "sticky",
                top: 0,
                left: 0,
                zIndex: 2,
                background: INK.surface,
                borderBottom: "2px solid #252a31",
                textAlign: "left",
              }}
            >
              Row
            </th>
            {columns.map((column) => (
              <th
                key={column}
                scope='col'
                style={{
                  padding: "9px 10px",
                  position: "sticky",
                  top: 0,
                  zIndex: 1,
                  background: INK.surface,
                  borderBottom: "2px solid #252a31",
                  textAlign: "right",
                  ...NUMERIC,
                }}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label) => (
            <tr key={label}>
              <th
                scope='row'
                style={{
                  padding: "9px 12px",
                  position: "sticky",
                  left: 0,
                  background: INK.surface,
                  borderBottom: "1px solid #e6e8eb",
                  textAlign: "left",
                  whiteSpace: "nowrap",
                  fontWeight: 550,
                }}
              >
                {label}
              </th>
              {columns.map((column) => {
                const value = byKey.get(label + "|" + column);
                const background =
                  value === undefined ? INK.wash : color(value);
                const foreground =
                  value !== undefined &&
                  (value - min) / Math.max(1, max - min) > 0.66
                    ? "#ffffff"
                    : INK.text;
                return (
                  <td
                    key={column}
                    style={{
                      padding: "9px 10px",
                      borderBottom: "1px solid rgba(255,255,255,0.55)",
                      background,
                      color: foreground,
                      textAlign: "right",
                      ...NUMERIC,
                    }}
                  >
                    {value === undefined ? "—" : format(value) + unit}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default withChartTheme(HeatmapTable);
