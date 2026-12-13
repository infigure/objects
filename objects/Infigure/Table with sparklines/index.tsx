import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";
import { MiniLineChart } from "../Chart primitives/parts/sparkline";
import { groupTableSeries, type TableSeriesRow } from "./table-primitives";

type TableRow = TableSeriesRow;
export type DataTableProps = {
  data?: unknown;
  query?: string;
  width?: number | string;
  height?: number | string;
  rowLabel?: string;
  valueLabel?: string;
  unit?: string;
  accent?: string;
};
const cell: React.CSSProperties = {
  padding: "10px 12px",
  borderBottom: "1px solid #e6e8eb",
  verticalAlign: "middle",
};

const readTableRows = groupTableSeries;

export function DataTable({
  data,
  query = "",
  width = "100%",
  height = "100%",
  rowLabel = "Country",
  valueLabel = "Latest",
  unit = "%",
  accent = "#0f8b99",
}: DataTableProps) {
  const INK = useInk();
  const rows = React.useMemo(() => readTableRows(data), [data]);
  const visible = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows
      .filter((row) => !needle || row.label.toLowerCase().includes(needle))
      .sort((a, b) => b.latest - a.latest);
  }, [query, rows]);
  const xExtent = d3.extent(
    rows.flatMap((row) => row.points.map((point) => point.x))
  ) as [number, number];
  const maxLatest = d3.max(rows, (row) => row.latest) ?? 1;
  const format = d3.format(",.1~f");
  const signed = (value: number) =>
    (value > 0 ? "+" : value < 0 ? "−" : "±") + format(Math.abs(value));

  return (
    <div
      role='region'
      aria-label='Interactive table with sparklines'
      tabIndex={0}
      style={{
        width,
        height,
        overflow: "auto",
        fontFamily: INK.font,
        color: INK.text,
      }}
    >
      <table
        style={{
          width: "100%",
          minWidth: 620,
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
                ...cell,
                position: "sticky",
                top: 0,
                zIndex: 1,
                background: INK.surface,
                borderBottom: "2px solid #252a31",
                textAlign: "left",
              }}
            >
              {rowLabel}
            </th>
            <th
              scope='col'
              style={{
                ...cell,
                position: "sticky",
                top: 0,
                zIndex: 1,
                background: INK.surface,
                borderBottom: "2px solid #252a31",
                textAlign: "right",
              }}
            >
              {valueLabel} {xExtent[1]}
            </th>
            <th
              scope='col'
              style={{
                ...cell,
                position: "sticky",
                top: 0,
                zIndex: 1,
                background: INK.surface,
                borderBottom: "2px solid #252a31",
                textAlign: "right",
              }}
            >
              Change
            </th>
            <th
              scope='col'
              style={{
                ...cell,
                position: "sticky",
                top: 0,
                zIndex: 1,
                background: INK.surface,
                borderBottom: "2px solid #252a31",
                minWidth: 190,
              }}
            >
              {xExtent[0]}–{xExtent[1]}
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.label}>
              <th
                scope='row'
                style={{
                  ...cell,
                  textAlign: "left",
                  fontWeight: 550,
                  whiteSpace: "nowrap",
                }}
              >
                {row.label}
              </th>
              <td
                style={{
                  ...cell,
                  textAlign: "right",
                  whiteSpace: "nowrap",
                  ...NUMERIC,
                }}
              >
                <strong>
                  {format(row.latest)}
                  {unit}
                </strong>
                <div
                  style={{
                    height: 4,
                    width: 110,
                    margin: "5px 0 0 auto",
                    borderRadius: 2,
                    background: INK.wash,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width:
                        Math.max(
                          0,
                          Math.min(100, (row.latest / maxLatest) * 100)
                        ) + "%",
                      height: "100%",
                      background: accent,
                    }}
                  />
                </div>
              </td>
              <td
                style={{
                  ...cell,
                  textAlign: "right",
                  whiteSpace: "nowrap",
                  color: row.change >= 0 ? "#19745d" : "#b34a3a",
                  ...NUMERIC,
                }}
              >
                {signed(row.change)}
                <span style={{ color: INK.faint }}> pts</span>
              </td>
              <td style={{ ...cell, minWidth: 190 }}>
                <MiniLineChart
                  points={row.points}
                  width={180}
                  height={32}
                  color={accent}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {visible.length === 0 ? (
        <div style={{ padding: 24, textAlign: "center", color: INK.faint }}>
          No matches
        </div>
      ) : null}
    </div>
  );
}

function DataTableTemplate(props: {
  data?: unknown;
  width?: number;
  height?: number;
  rowLabel?: string;
  valueLabel?: string;
  unit?: string;
  accent?: string;
}) {
  return <DataTable {...props} />;
}

export default withChartTheme(DataTableTemplate);
