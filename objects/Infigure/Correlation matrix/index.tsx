import React from "react";
import * as d3 from "d3";
import {
  Empty,
  PlotArea,
  Tooltip,
  measureText,
  parseList,
  toNumber,
  toRows,
  useInk,
  withChartTheme,
  type ChartProps,
  type Row,
} from "../Chart primitives/parts/figure";

// How every numeric column moves with every other: Pearson's r for each pair,
// blue where they rise together and red where one falls as the other rises.
// Bind any table; its numeric columns are compared.

type CorrelationMatrixProps = ChartProps & {
  /** Columns to leave out. */
  hidden?: string;
  showValues?: boolean;
  /** Draw each pair once, below the diagonal. */
  lowerOnly?: boolean;
};

const pearson = (xs: number[], ys: number[]) => {
  const pairs = xs.map((x, index) => [x, ys[index]] as const).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (pairs.length < 3) return NaN;
  const meanX = d3.mean(pairs, ([x]) => x) ?? 0;
  const meanY = d3.mean(pairs, ([, y]) => y) ?? 0;
  const covariance = d3.sum(pairs, ([x, y]) => (x - meanX) * (y - meanY));
  const spread = Math.sqrt(d3.sum(pairs, ([x]) => (x - meanX) ** 2) * d3.sum(pairs, ([, y]) => (y - meanY) ** 2));
  return spread === 0 ? NaN : covariance / spread;
};

function CorrelationMatrix({ data, width, height, hidden = "", showValues = true, lowerOnly = true }: CorrelationMatrixProps) {
  const ink = useInk();
  const [hover, setHover] = React.useState<{ a: string; b: string; r: number; x: number; y: number } | null>(null);
  const { columns, matrix } = React.useMemo(() => {
    const rows: Row[] = toRows(data);
    const skip = new Set(parseList(hidden));
    const keys: string[] = [];
    for (const row of rows.slice(0, 50)) for (const key of Object.keys(row)) if (!keys.includes(key) && !skip.has(key)) keys.push(key);
    const columns = keys.filter((key) => {
      const values = rows.map((row) => row[key]).filter((value) => value !== null && value !== undefined && value !== "");
      return values.length > 2 && values.every((value) => Number.isFinite(toNumber(value)));
    });
    const series = new Map(columns.map((key) => [key, rows.map((row) => toNumber(row[key]))]));
    const matrix = columns.map((a) => columns.map((b) => (a === b ? 1 : pearson(series.get(a)!, series.get(b)!))));
    return { columns, matrix };
  }, [data, hidden]);
  if (columns.length < 2) return <Empty width={width} height={height}>Connect a table with two or more numeric columns.</Empty>;
  const color = d3.scaleDiverging<string>(d3.interpolateRdBu).domain([-1, 0, 1]);
  const labelWidth = Math.min(160, 12 + Math.max(...columns.map((column) => measureText(column, 11.5, 500))));
  return (
    <div style={{ position: "relative", width: width ?? "100%", height: height ?? "100%", fontFamily: ink.font }}>
      <PlotArea onPointerLeave={() => setHover(null)}>
        {({ width: w, height: h }) => {
          const margin = { top: labelWidth * 0.75, right: 8, bottom: 8, left: labelWidth };
          const size = Math.max(40, Math.min(w - margin.left - margin.right, h - margin.top - margin.bottom));
          const band = d3.scaleBand().domain(columns).range([0, size]).padding(0.04);
          return (
            <>
              <svg width={w} height={h} role='img' aria-label='Correlation matrix' style={{ display: "block", overflow: "visible" }}>
                <g transform={`translate(${margin.left},${margin.top})`}>
                  {columns.map((column) => (
                    <g key={`labels-${column}`}>
                      <text x={-8} y={(band(column) ?? 0) + band.bandwidth() / 2} dy='0.32em' textAnchor='end' fontSize={11.5} fill={ink.text}>
                        {column}
                      </text>
                      <text
                        transform={`translate(${(band(column) ?? 0) + band.bandwidth() / 2},-8) rotate(-45)`}
                        fontSize={11.5}
                        fill={ink.text}
                      >
                        {column}
                      </text>
                    </g>
                  ))}
                  {matrix.map((values, i) =>
                    values.map((r, j) => {
                      if (lowerOnly && j > i) return null;
                      const a = columns[i];
                      const b = columns[j];
                      const cell = band.bandwidth();
                      return (
                        <g key={`${a}-${b}`} transform={`translate(${band(b) ?? 0},${band(a) ?? 0})`} onPointerEnter={() => setHover({ a, b, r, x: margin.left + (band(b) ?? 0) + cell / 2, y: margin.top + (band(a) ?? 0) })}>
                          <rect width={cell} height={cell} rx={2} fill={Number.isFinite(r) ? color(r) : ink.wash} opacity={hover && (hover.a !== a || hover.b !== b) ? 0.75 : 1} />
                          {showValues && cell > 26 && Number.isFinite(r) ? (
                            <text x={cell / 2} y={cell / 2} dy='0.32em' textAnchor='middle' fontSize={Math.min(12, cell / 3)} fill={Math.abs(r) > 0.55 ? "#ffffff" : "#1f2328"}>
                              {r.toFixed(2)}
                            </text>
                          ) : null}
                        </g>
                      );
                    })
                  )}
                </g>
              </svg>
              {hover ? (
                <Tooltip
                  x={hover.x}
                  y={hover.y}
                  bounds={{ width: w, height: h }}
                  title={`${hover.a} · ${hover.b}`}
                  rows={[{ label: "r", value: Number.isFinite(hover.r) ? hover.r.toFixed(2) : "–", color: Number.isFinite(hover.r) ? color(hover.r) : undefined, mark: "square" }]}
                />
              ) : null}
            </>
          );
        }}
      </PlotArea>
    </div>
  );
}

export default withChartTheme(CorrelationMatrix);
