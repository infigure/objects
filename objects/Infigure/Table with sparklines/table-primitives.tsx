import * as d3 from "d3";
import {
  toNumber,
  toRows,
  toText,
  useInk,
} from "../Chart primitives/parts/figure";

export type TableSeriesPoint = { x: number; y: number };
export type TableSeriesRow = {
  label: string;
  points: TableSeriesPoint[];
  first: TableSeriesPoint;
  last: TableSeriesPoint;
  latest: number;
  change: number;
};

export function groupTableSeries(data: unknown): TableSeriesRow[] {
  const grouped = d3.group(
    toRows(data)
      .map((row) => ({
        label: toText(row.label),
        x: toNumber(row.x),
        y: toNumber(row.y),
      }))
      .filter(
        (row) => row.label && Number.isFinite(row.x) && Number.isFinite(row.y)
      ),
    (row) => row.label
  );

  return Array.from(grouped, ([label, rows]) => {
    const points = rows.map(({ x, y }) => ({ x, y })).sort((a, b) => a.x - b.x);
    const first = points[0];
    const last = points[points.length - 1];
    return {
      label,
      points,
      first,
      last,
      latest: last.y,
      change: last.y - first.y,
    };
  });
}
