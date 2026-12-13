import React from "react";
import { withChartTheme } from "../Chart primitives/parts/figure";

const readText = (value: unknown, fallback = "") => {
  if (typeof value === "string") {
    return value.trim().length > 0 ? value : fallback;
  }
  if (value == null) {
    return fallback;
  }
  return String(value);
};

const readNumber = (value: unknown, fallback: number) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const readColor = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim().length > 0 ? value : fallback;

const toTitleCase = (value: string) =>
  value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatValue = (value: unknown, key: string) => {
  const numeric = readNumber(value, NaN);
  if (!Number.isFinite(numeric)) return String(value ?? "");
  const normalizedKey = key.toLowerCase();
  if (
    normalizedKey.includes("revenue") ||
    normalizedKey.includes("pipeline") ||
    normalizedKey.includes("arr")
  ) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(numeric);
  }
  if (
    normalizedKey.includes("rate") ||
    normalizedKey.includes("margin") ||
    normalizedKey.includes("share")
  ) {
    return `${numeric}%`;
  }
  return new Intl.NumberFormat("en-US").format(numeric);
};

type RankedDetailTableProps = {
  data?: unknown;
  width?: number;
  height?: number;
  accentColor?: string;
  trackColor?: string;
  textColor?: string;
  mutedColor?: string;
  surfaceColor?: string;
  padding?: number;
  badgeSize?: number;
  fontSize?: number;
};

function RankedDetailTable({
  data,
  width,
  height,
  accentColor: accentColorParam = "#2563EB",
  trackColor: trackColorParam = "#E5E7EB",
  textColor: textColorParam = "#111827",
  mutedColor: mutedColorParam = "#6B7280",
  surfaceColor: surfaceColorParam = "#FFFFFF",
  padding: paddingParam = 20,
  badgeSize: badgeSizeParam = 24,
  fontSize: fontSizeParam = 13,
}: RankedDetailTableProps) {

  const rows = (Array.isArray(data) ? data : [])
    .filter((row) => row && typeof row === "object" && !Array.isArray(row))
    .map((row) => ({ ...row }));

  const accentColor = readColor(accentColorParam, "#2563EB");
  const trackColor = readColor(trackColorParam, "#E5E7EB");
  const textColor = readColor(textColorParam, "#111827");
  const mutedColor = readColor(mutedColorParam, "#6B7280");
  const surfaceColor = readColor(surfaceColorParam, "#FFFFFF");
  const padding = Math.max(8, readNumber(paddingParam, 20));
  const badgeSize = Math.max(16, readNumber(badgeSizeParam, 24));
  const fontSize = Math.max(10, readNumber(fontSizeParam, 13));

  if (rows.length === 0) {
    return (
      <div
        style={{
          width,
          height,
          boxSizing: "border-box",
          padding,
          backgroundColor: surfaceColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: textColor,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          fontSize,
        }}
      >
        Connect ranked rows to render the table.
      </div>
    );
  }

  const firstRow = rows[0] as Record<string, unknown>;
  const keys = Object.keys(firstRow);
  const rankField =
    ["revenue", "score", "value", "pipeline"].find((candidate) =>
      keys.some((key) => key.toLowerCase() === candidate)
    ) ??
    keys.find((key) => Number.isFinite(readNumber(firstRow[key], NaN))) ??
    keys[0] ??
    null;

  const rankedRows = [...rows].sort((left, right) => {
    const leftValue = rankField
      ? readNumber((left as Record<string, unknown>)[rankField], 0)
      : 0;
    const rightValue = rankField
      ? readNumber((right as Record<string, unknown>)[rankField], 0)
      : 0;
    return rightValue - leftValue;
  });

  const maxValue = Math.max(
    1,
    ...rankedRows.map((row) =>
      rankField ? readNumber((row as Record<string, unknown>)[rankField], 0) : 0
    )
  );
  const columns = Object.keys(rankedRows[0]).filter(
    (column) => column !== "rank"
  );

  return (
    <div
      role='region'
      aria-label='Interactive ranked table'
      tabIndex={0}
      style={{
        width,
        height,
        boxSizing: "border-box",
        padding,
        backgroundColor: surfaceColor,
        overflow: "hidden",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
        color: textColor,
      }}
    >
      <table
        style={{
          width: "100%",
          borderCollapse: "separate",
          borderSpacing: 0,
          tableLayout: "fixed",
        }}
      >
        <thead>
          <tr>
            {["#", ...columns].map((columnKey) => (
              <th
                key={columnKey}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  padding: "0 10px 8px 10px",
                  textAlign: "left",
                  color: mutedColor,
                }}
              >
                {columnKey === "#" ? "#" : toTitleCase(columnKey)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rankedRows.map((row, index) => (
            <tr key={index}>
              <td style={{ padding: 10, verticalAlign: "middle" }}>
                <div
                  style={{
                    width: badgeSize,
                    height: badgeSize,
                    borderRadius: 999,
                    background: index < 3 ? accentColor : trackColor,
                    color: index < 3 ? "#FFFFFF" : textColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {index + 1}
                </div>
              </td>
              {columns.map((columnKey) => {
                const value = (row as Record<string, unknown>)[columnKey];
                const isRankField = columnKey === rankField;
                const numericValue = readNumber(value, 0);
                return (
                  <td
                    key={columnKey}
                    style={{
                      padding: 10,
                      verticalAlign: "middle",
                      borderTop: `1px solid ${trackColor}`,
                      fontSize,
                    }}
                  >
                    {isRankField ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>
                          {formatValue(value, columnKey)}
                        </div>
                        <div
                          style={{
                            height: 6,
                            width: "100%",
                            background: trackColor,
                            borderRadius: 999,
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              height: "100%",
                              width: `${Math.max(8, (numericValue / maxValue) * 100)}%`,
                              background: accentColor,
                              borderRadius: 999,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      formatValue(value, columnKey)
                    )}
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

export default withChartTheme(RankedDetailTable);
