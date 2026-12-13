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
import {
  COUNTRIES,
  NAME_ALIASES,
  type Country,
} from "../Geo primitives/parts/world";

// A geographic point map: each value is a mark at the centroid of its
// country. The geography is context only; the data remains the marks.

type PointMapProps = {
  data?: unknown;
  width?: number;
  height?: number;
  accent?: string;
};

function PointMap({
  data,
  accent = "#2a9d8f",
}: PointMapProps) {
  const INK = useInk();
  const countries: Country[] = COUNTRIES;
  const [hover, setHover] = React.useState<{
    country: Country;
    x: number;
    y: number;
  } | null>(null);
  const svgRef = React.useRef<SVGSVGElement | null>(null);


  const values = React.useMemo(() => {
    const byCode = new Map<string, { value: number; name: string }>();
    const byName = new Map<string, { value: number; name: string }>();
    for (const row of toRows(data)) {
      const value = toNumber(row.value);
      if (!Number.isFinite(value)) continue;
      const name = toText(row.name);
      const entry = { value, name };
      const code = toText(row.code).toUpperCase();
      if (code) byCode.set(code, entry);
      if (name) byName.set(name.toLowerCase(), entry);
    }
    return (country: Country) => {
      const key = country.name.toLowerCase();
      return (
        byCode.get(country.code) ??
        byName.get(NAME_ALIASES[key] ?? key) ??
        byName.get(key) ??
        null
      );
    };
  }, [data]);

  return (
    <PlotArea onPointerLeave={() => setHover(null)}>
      {({ width: w, height: h }) => {
        const projection = d3.geoEqualEarth();
        {
          projection.fitExtent(
            [
              [2, 2],
              [w - 2, h - 2],
            ],
            {
              type: "FeatureCollection",
              features: countries.map((country) => country.feature),
            } as GeoJSON.FeatureCollection
          );
        }
        const path = d3.geoPath(projection);
        const points = countries.flatMap((country) => {
          const entry = values(country);
          const [x, y] = path.centroid(country.feature);
          return entry && Number.isFinite(x) && Number.isFinite(y)
            ? [{ country, entry, x, y }]
            : [];
        });
        const maxValue = Math.max(
          1,
          d3.max(points, ({ entry }) => Math.abs(entry.value)) ?? 1
        );
        const radius = d3.scaleSqrt().domain([0, maxValue]).range([3, 10]);
        const hovered = hover?.country ?? null;
        const hoveredEntry = hovered ? values(hovered) : null;
        return (
          <>
            <svg
              ref={svgRef}
              width={w}
              height={h}
              style={{ display: "block", overflow: "visible" }}
            >
              {countries.map((country) => (
                <path
                  key={country.id || country.name}
                  d={path(country.feature) ?? ""}
                  fill='none'
                  stroke={INK.grid}
                  strokeWidth={0.6}
                  vectorEffect='non-scaling-stroke'
                />
              ))}
              {points.map(({ country, entry, x, y }) => {
                const active = hovered?.id === country.id;
                return (
                  <circle
                    key={country.id || country.name}
                    cx={x}
                    cy={y}
                    r={
                      active
                        ? radius(Math.abs(entry.value)) + 2
                        : radius(Math.abs(entry.value))
                    }
                    fill={accent}
                    fillOpacity={active ? 1 : 0.85}
                    stroke={INK.surface}
                    strokeWidth={active ? 2 : 1}
                    onPointerMove={(event) => {
                      const bounds = svgRef.current?.getBoundingClientRect();
                      if (!bounds) return;
                      const scale = bounds.width / w || 1;
                      setHover({
                        country,
                        x: (event.clientX - bounds.left) / scale,
                        y: (event.clientY - bounds.top) / scale,
                      });
                    }}
                    aria-label={`${entry.name || country.name}: ${d3.format(",.1f")(entry.value)}`}
                  />
                );
              })}
            </svg>
            {hover && hovered && hoveredEntry ? (
              <Tooltip
                x={hover.x}
                y={hover.y}
                bounds={{ width: w, height: h }}
                title={hoveredEntry.name || hovered.name}
                rows={[
                  {
                    label: "Value",
                    value: d3.format(",.1f")(hoveredEntry.value),
                    color: accent,
                    mark: "dot",
                  },
                ]}
              />
            ) : null}
          </>
        );
      }}
    </PlotArea>
  );
}

export default withChartTheme(PointMap);
