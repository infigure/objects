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

type FunnelChartProps = {
  data?: unknown;
  width?: number;
  height?: number;
  padding?: number;
  bandGap?: number;
};

function FunnelChart({
  data,
  width = 640,
  height = 420,
  bandGap = 10,
  padding = 24,
}: FunnelChartProps) {
  const INK = useInk();
  const ink = {
    text: INK.text,
    muted: INK.muted,
    accent: INK.accent,
    surface: INK.surface,
    grid: INK.muted,
  };
  const rows = toRows(data)
    .map((row, index) => ({
      label: toText(row.label ?? row.stage) || "Stage " + (index + 1),
      value: Math.max(0, toNumber(row.value ?? row.users) || 0),
    }))
    .filter((row) => row.value > 0);
  const w = Math.max(360, Number(width) || 640);
  const h = Math.max(240, Number(height) || 420);
  const [active, setActive] = React.useState<number | null>(null);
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
        Connect funnel stages to render this visual.
      </div>
    );

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: INK.font,
      }}
    >
      <PlotArea>
        {({ width: pw, height: ph }) => {
          const innerW = Math.max(1, pw - Number(padding) * 2);
          const innerH = Math.max(1, ph - 54);
          const center = innerW / 2;
          const maxWidth = innerW * 0.82;
          const minWidth = innerW * 0.34;
          const maxValue = d3.max(rows, (row) => row.value) || 1;
          const widthScale = d3
            .scaleLinear()
            .domain([0, maxValue])
            .range([minWidth, maxWidth]);
          const gap = Math.max(4, Number(bandGap) || 10);
          const bandH = Math.max(
            26,
            (innerH - gap * (rows.length - 1)) / rows.length
          );
          const colors = d3
            .scaleOrdinal<string, string>()
            .domain(rows.map((row) => row.label))
            .range(INK.series);
          const format = d3.format(",.3~s");
          return (
            <svg
              width={pw}
              height={ph}
              role='img'
              aria-label='Funnel chart'
              style={{ overflow: "visible" }}
            >
              <g transform={"translate(" + Number(padding) + ",24)"}>
                {rows.map((row, index) => {
                  const y0 = index * (bandH + gap);
                  const topW = widthScale(row.value);
                  const nextValue = rows[index + 1]?.value ?? row.value;
                  const bottomW = widthScale(nextValue);
                  const fill = colors(row.label);
                  const isActive = active === index;
                  const text = d3.hsl(fill).l > 0.62 ? ink.text : ink.surface;
                  const conversion =
                    index === 0
                      ? 100
                      : (row.value / rows[index - 1].value) * 100;
                  return (
                    <g
                      key={row.label}
                      onPointerEnter={() => setActive(index)}
                      onPointerLeave={() => setActive(null)}
                    >
                      <polygon
                        points={
                          center -
                          topW / 2 +
                          "," +
                          y0 +
                          " " +
                          (center + topW / 2) +
                          "," +
                          y0 +
                          " " +
                          (center + bottomW / 2) +
                          "," +
                          (y0 + bandH) +
                          " " +
                          (center - bottomW / 2) +
                          "," +
                          (y0 + bandH)
                        }
                        fill={fill}
                        stroke={isActive ? ink.accent : ink.surface}
                        strokeWidth={isActive ? 2 : 1}
                        strokeOpacity={isActive ? 1 : 0.7}
                      />
                      <text
                        x={center}
                        y={y0 + bandH / 2 - 2}
                        textAnchor='middle'
                        fill={text}
                        fontSize={13}
                        fontWeight={700}
                      >
                        {row.label}
                      </text>
                      <text
                        x={center}
                        y={y0 + bandH / 2 + 16}
                        textAnchor='middle'
                        fill={text}
                        fontSize={11}
                        opacity={0.82}
                      >
                        {format(row.value)}
                        {index > 0
                          ? " · " +
                            d3.format(".0f")(conversion) +
                            "% of previous"
                          : ""}
                      </text>
                    </g>
                  );
                })}
                <line
                  x1={center - maxWidth / 2}
                  x2={center + maxWidth / 2}
                  y1={rows.length * (bandH + gap) - gap + 12}
                  y2={rows.length * (bandH + gap) - gap + 12}
                  stroke={ink.grid}
                />
              </g>
            </svg>
          );
        }}
      </PlotArea>
      {active !== null ? (
        <Tooltip
          x={Math.min(w - 230, 180)}
          y={40 + active * 34}
          bounds={{ width: w, height: h }}
          title={rows[active].label}
          rows={[
            {
              label: "Users",
              value: d3.format(",.0f")(rows[active].value),
              color: ink.accent,
            },
            ...(active > 0
              ? [
                  {
                    label: "Conversion",
                    value:
                      d3.format(".1f")(
                        (rows[active].value / rows[active - 1].value) * 100
                      ) + "%",
                    color: ink.text,
                  },
                ]
              : []),
          ]}
          footer='Hover a stage to inspect'
        />
      ) : null}
    </div>
  );
}

export default withChartTheme(FunnelChart);
