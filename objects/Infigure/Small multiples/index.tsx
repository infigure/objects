import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
  PlotArea,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";
// The line chart is another file's Template, imported by its address.
import { LineChart, type LineSeries } from "./line-chart";

// One panel per group, each the Line chart Template on a shared scale. Every
// other group sits behind as context, a shaded band marks a period, and
// hovering any panel reads the same moment in all of them.

type SmallMultiplesProps = {
  data?: unknown;
  width?: number;
  height?: number;
  unit?: string;
  bandStart?: number;
  bandEnd?: number;
  bandLabel?: string;
  minPanelWidth?: number;
  accent?: string;
};

function SmallMultiples({
  data,
  width,
  height,
  unit = "bn t",
  bandStart = 2019.5,
  bandEnd = 2020.5,
  bandLabel = "Covid-19",
  minPanelWidth = 220,
  accent = "#2b2f36",
}: SmallMultiplesProps) {
  const INK = useInk();
  const [hoverX, setHoverX] = React.useState<number | null>(null);

  const groups = React.useMemo(() => {
    const grouped = d3.group(
      toRows(data)
        .map((row) => ({
          group: toText(row.group),
          x: toNumber(row.x),
          y: toNumber(row.y),
        }))
        .filter(
          (row) => row.group && Number.isFinite(row.x) && Number.isFinite(row.y)
        ),
      (row) => row.group
    );
    return Array.from(grouped, ([name, points]) => ({
      name,
      points: points.map(({ x, y }) => ({ x, y })).sort((a, b) => a.x - b.x),
    })).sort(
      (a, b) =>
        (b.points[b.points.length - 1]?.y ?? 0) -
        (a.points[a.points.length - 1]?.y ?? 0)
    );
  }, [data]);

  const all = groups.flatMap((group) => group.points);
  const xDomain = d3.extent(all, (point) => point.x) as [number, number];
  const yDomain: [number, number] = [0, d3.max(all, (point) => point.y) ?? 1];
  const number = d3.format(",.1~f");
  const band =
    Number.isFinite(bandStart) &&
    Number.isFinite(bandEnd) &&
    bandEnd > bandStart
      ? { from: bandStart, to: bandEnd }
      : null;

  return (
    <div
      style={{
        position: "relative",
        width: width ?? "100%",
        height: height ?? "100%",
      }}
    >
      <PlotArea onPointerLeave={() => setHoverX(null)}>
        {({ width: w, height: h }) => {
          if (groups.length === 0) return null;
          const columns = Math.max(
            1,
            Math.min(groups.length, Math.floor((w + 24) / (minPanelWidth + 24)))
          );
          const rowsCount = Math.ceil(groups.length / columns);
          const gapX = 28;
          const gapY = 22;
          const panelWidth = (w - gapX * (columns - 1)) / columns;
          const panelHeight = (h - gapY * (rowsCount - 1)) / rowsCount;
          const head = 22;

          return (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${columns}, 1fr)`,
                columnGap: gapX,
                rowGap: gapY,
              }}
            >
              {groups.map((group, index) => {
                const isBottom = index + columns >= groups.length;
                const point =
                  hoverX === null
                    ? null
                    : (group.points.find(
                        (candidate) => candidate.x === hoverX
                      ) ?? null);
                const last = group.points[group.points.length - 1];
                const series: LineSeries[] = [
                  ...groups
                    .filter((other) => other.name !== group.name)
                    .map((other) => ({
                      id: other.name,
                      label: other.name,
                      points: other.points,
                      role: "context" as const,
                    })),
                  {
                    id: group.name,
                    label: group.name,
                    points: group.points,
                    color: accent,
                  },
                ];
                return (
                  <div
                    key={group.name}
                    style={{ height: panelHeight, minWidth: 0 }}
                  >
                    <div
                      style={{
                        height: head,
                        display: "flex",
                        alignItems: "baseline",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13.5,
                          fontWeight: 650,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {group.name}
                      </span>
                      <span
                        style={{ fontSize: 12, color: INK.muted, ...NUMERIC }}
                      >
                        {point
                          ? `${point.x}: ${number(point.y)} ${unit}`
                          : `${number(last.y)} ${unit}`}
                      </span>
                    </div>
                    <LineChart
                      series={series}
                      width={panelWidth}
                      height={Math.max(40, panelHeight - head)}
                      xDomain={xDomain}
                      yDomain={yDomain}
                      yTickCount={3}
                      unit={unit}
                      area
                      showYAxis={index % columns === 0}
                      showXAxis={isBottom}
                      band={
                        band
                          ? {
                              ...band,
                              label: index === 0 ? bandLabel : undefined,
                            }
                          : null
                      }
                      hoverX={hoverX}
                      onHoverX={(at) => at !== null && setHoverX(at)}
                    />
                  </div>
                );
              })}
            </div>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(SmallMultiples);
