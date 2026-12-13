import React from "react";
import * as d3 from "d3";
import {
  PlotArea,
  Tooltip,
  toNumber,
  toRows,
  toText,
  useInk,
  withChartTheme,
} from "../Chart primitives/parts/figure";

type StackedColumnsProps = {
  data?: unknown;
  width?: number;
  height?: number;
  primary?: string;
  secondary?: string;
};

function StackedColumns({
  data,
  width = 640,
  height = 360,
  primary = "",
  secondary = "",
}: StackedColumnsProps) {
  const INK = useInk();
  const ink = {
    text: INK.text,
    muted: INK.muted,
    grid: INK.muted,
    accent: INK.accent,
    series: INK.series,
  };
  const rows = toRows(data)
    .map((row, index) => ({
      label:
        toText(row.label ?? row.category ?? row.name) || "Item " + (index + 1),
      value: toNumber(row.value ?? row.primary ?? row.actual),
      secondary: toNumber(row.secondary ?? row.target ?? row.forecast),
    }))
    .filter((row) => Number.isFinite(row.value));
  const w = Math.max(320, Number(width) || 640);
  const h = Math.max(220, Number(height) || 360);
  const color = primary || ink.accent;
  const second = secondary || ink.series?.[1] || "#3B82F6";
  const [active, setActive] = React.useState<number | null>(null);
  const [focus, setFocus] = React.useState(0);
  if (!rows.length)
    return (
      <div
        style={{
          width: w,
          height: h,
          display: "grid",
          placeItems: "center",
          color: ink.muted,
        }}
      >
        Connect data rows to render this visual.
      </div>
    );
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 160,
        fontFamily: INK.font,
      }}
    >
      <PlotArea>
        {({ width: pw, height: ph }) => {
          const m = {
            top: 18,
            right: 20,
            bottom: 42,
            left: Math.min(180, Math.max(72, pw * 0.22)),
          };
          const innerW = Math.max(1, pw - m.left - m.right);
          const innerH = Math.max(1, ph - m.top - m.bottom);
          const max = Math.max(
            1,
            d3.max(rows, (d) =>
              Math.max(
                d.value,
                Number.isFinite(d.secondary) ? d.secondary : d.value
              )
            ) || 1
          );
          const x = d3.scaleLinear().domain([0, max]).range([0, innerW]);
          const y = d3
            .scaleBand()
            .domain(rows.map((d) => d.label))
            .range([0, innerH])
            .padding(0.24);
          return (
            <svg
              width={pw}
              height={ph}
              role='img'
              aria-label='StackedColumns'
              style={{ overflow: "visible" }}
            >
              <g transform={"translate(" + m.left + "," + m.top + ")"}>
                {d3.ticks(0, max, 4).map((tick) => (
                  <line
                    key={tick}
                    x1={x(tick)}
                    x2={x(tick)}
                    y1={0}
                    y2={innerH}
                    stroke={ink.grid}
                    strokeOpacity={0.7}
                  />
                ))}
                {rows.map((row, index) => {
                  const y0 = y(row.label) ?? 0;
                  const barH = y.bandwidth();
                  const isActive = active === index || focus === index;
                  return (
                    <g
                      key={row.label}
                      tabIndex={0}
                      role='img'
                      aria-label={row.label + ": " + row.value}
                      transform={"translate(0," + y0 + ")"}
                      onPointerEnter={() => setActive(index)}
                      onFocus={() => setFocus(index)}
                      onPointerLeave={() => setActive(null)}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown")
                          setFocus(Math.min(rows.length - 1, index + 1));
                        if (event.key === "ArrowUp")
                          setFocus(Math.max(0, index - 1));
                      }}
                      style={{ outline: "none" }}
                    >
                      <text
                        x={-10}
                        y={barH / 2}
                        dy='.35em'
                        textAnchor='end'
                        fill={ink.text}
                        fontSize={12}
                        style={{ userSelect: "none" }}
                      >
                        {row.label}
                      </text>
                      <rect
                        width={x(row.value)}
                        height={barH}
                        rx={Math.min(6, barH / 2)}
                        fill={color}
                        opacity={isActive ? 1 : 0.9}
                      />
                      {Number.isFinite(row.secondary) ? (
                        <rect
                          x={x(row.value)}
                          width={Math.max(1, x(row.secondary))}
                          height={barH}
                          fill={second}
                          opacity={0.65}
                        />
                      ) : null}
                      <text
                        x={x(row.value) + 8}
                        y={barH / 2}
                        dy='.35em'
                        fill={ink.text}
                        fontSize={11}
                      >
                        {d3.format(",.2~f")(row.value)}
                      </text>
                      {isActive ? (
                        <rect
                          x={-4}
                          y={-4}
                          width={innerW + 8}
                          height={barH + 8}
                          fill='none'
                          stroke={ink.accent}
                          strokeOpacity={0.4}
                          rx={6}
                          pointerEvents='none'
                        />
                      ) : null}
                    </g>
                  );
                })}
              </g>
            </svg>
          );
        }}
      </PlotArea>
      {active !== null ? (
        <Tooltip
          x={Math.min(w - 220, 180)}
          y={40 + active * 24}
          bounds={{ width: w, height: h }}
          title={rows[active].label}
          rows={[
            {
              label: "Value",
              value: d3.format(",.2~f")(rows[active].value),
              color,
            },
            ...(Number.isFinite(rows[active].secondary)
              ? [
                  {
                    label: "Reference",
                    value: d3.format(",.2~f")(rows[active].secondary),
                    color: second,
                  },
                ]
              : []),
          ]}
          footer='Use ↑ ↓ to inspect'
        />
      ) : null}
    </div>
  );
}
export default withChartTheme(StackedColumns);
