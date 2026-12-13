import React from "react";
import * as d3 from "d3";

import {
  NUMERIC,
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

// A world choropleth on the Equal Earth projection: stepped classes with a
// key you can hover to find every country in a class, a tooltip per country,
// and zoom buttons with drag to pan. Rows match countries by ISO alpha-3
// code, or by name.

type ChoroplethMapProps = {
  data?: unknown;
  width?: number;
  height?: number;
  unit?: string;
  valueLabel?: string;
  breaks?: string;
  scheme?: string;
};

const NO_DATA = "#e9ebee";
const SCHEMES: Record<string, (t: number) => string> = {
  OrRd: d3.interpolateOrRd,
  YlGnBu: d3.interpolateYlGnBu,
  Blues: d3.interpolateBlues,
  Viridis: (t) => d3.interpolateViridis(1 - t),
  Magma: (t) => d3.interpolateMagma(1 - t * 0.9),
};

function ChoroplethMap({
  data,
  width,
  height,
  unit = " t",
  valueLabel = "CO₂ per person",
  breaks = "1, 2, 4, 7, 10, 14",
  scheme = "OrRd",
}: ChoroplethMapProps) {
  const INK = useInk();
  const countries: Country[] = COUNTRIES;
  const [hover, setHover] = React.useState<{
    country: Country;
    x: number;
    y: number;
  } | null>(null);
  const [activeClass, setActiveClass] = React.useState<number | null>(null);
  const [zoom, setZoom] = React.useState(d3.zoomIdentity);
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const behaviour = React.useRef<d3.ZoomBehavior<
    SVGSVGElement,
    unknown
  > | null>(null);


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

  const thresholds = breaks
    .split(",")
    .map((entry) => Number(entry.trim()))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const interpolate = SCHEMES[scheme] ?? SCHEMES.OrRd;
  const palette = d3
    .range(thresholds.length + 1)
    .map((index) =>
      interpolate(0.1 + (0.85 * index) / Math.max(1, thresholds.length))
    );
  const classify = d3
    .scaleThreshold<number, number>()
    .domain(thresholds)
    .range(d3.range(thresholds.length + 1));
  const number = d3.format(",.1f");

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const zoomer = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      // D3 handles drag pan; map-owned wheel input pans, with pinch to zoom.
      .filter((event) => event.type !== "wheel" && !event.button)
      .on("zoom", (event) => setZoom(event.transform));
    behaviour.current = zoomer;
    d3.select(svg).call(zoomer).on("dblclick.zoom", null);
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const deltaScale =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? svg.clientHeight
            : 1;
      const deltaX = event.deltaX * deltaScale;
      const deltaY = event.deltaY * deltaScale;
      const selection = d3.select(svg);
      if (event.ctrlKey || event.metaKey) {
        const factor = Math.exp(-Math.max(-24, Math.min(24, deltaY)) * 0.006);
        selection.call(zoomer.scaleBy, factor, d3.pointer(event, svg));
      } else {
        const currentScale = d3.zoomTransform(svg).k;
        selection.call(
          zoomer.translateBy,
          (-deltaX * 2.5) / currentScale,
          (-deltaY * 2.5) / currentScale
        );
      }
    };
    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      svg.removeEventListener("wheel", handleWheel);
      d3.select(svg).on(".zoom", null);
    };
  }, [countries]);

  const zoomBy = (factor: number) => {
    if (svgRef.current && behaviour.current)
      d3.select(svgRef.current)
        .transition()
        .duration(180)
        .call(behaviour.current.scaleBy, factor);
  };
  const reset = () => {
    if (svgRef.current && behaviour.current)
      d3.select(svgRef.current)
        .transition()
        .duration(180)
        .call(behaviour.current.transform, d3.zoomIdentity);
  };

  const legend = (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 18,
        flexWrap: "wrap",
      }}
    >
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
          {valueLabel}
        </div>
        <div
          style={{ display: "flex" }}
          onPointerLeave={() => setActiveClass(null)}
        >
          {palette.map((color, index) => (
            <div
              key={color}
              onPointerEnter={() => setActiveClass(index)}
              style={{ width: 44, cursor: "default" }}
            >
              <div
                style={{
                  height: 10,
                  background: color,
                  outline:
                    activeClass === index ? `1px solid ${INK.text}` : "none",
                  outlineOffset: -1,
                  opacity:
                    activeClass === null || activeClass === index ? 1 : 0.4,
                }}
              />
              <div style={{ position: "relative", height: 16 }}>
                {index > 0 ? (
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 3,
                      transform: "translateX(-50%)",
                      fontSize: 11,
                      color: INK.muted,
                      ...NUMERIC,
                    }}
                  >
                    {d3.format("~g")(thresholds[index - 1])}
                    {index === palette.length - 1 ? unit : ""}
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontSize: 11.5,
          color: INK.muted,
          paddingBottom: 16,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            background: NO_DATA,
            borderRadius: 2,
          }}
        />{" "}
        No data
      </div>
    </div>
  );

  return (
    // The key reads the map's own colours, so it is part of the map.
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: width ?? "100%",
        height: height ?? "100%",
      }}
    >
      {legend}
      <div style={{ position: "relative", flex: "1 1 auto", minHeight: 0 }}>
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
            const fillOf = (country: Country) => {
              const entry = values(country);
              return entry ? palette[classify(entry.value)] : NO_DATA;
            };
            const inClass = (country: Country) => {
              if (activeClass === null) return true;
              const entry = values(country);
              return entry !== null && classify(entry.value) === activeClass;
            };
            const hovered = hover?.country ?? null;
            const hoveredEntry = hovered ? values(hovered) : null;
            return (
              <>
                <svg
                  ref={svgRef}
                  width={w}
                  height={h}
                  style={{
                    display: "block",
                    cursor: zoom.k > 1 ? "grab" : "default",
                    touchAction: "none",
                  }}
                >
                  <g transform={zoom.toString()}>
                    {countries.map((country) => (
                      <path
                        key={country.id || country.name}
                        d={path(country.feature) ?? ""}
                        fill={fillOf(country)}
                        fillOpacity={inClass(country) ? 1 : 0.18}
                        stroke={INK.surface}
                        strokeWidth={0.6}
                        vectorEffect='non-scaling-stroke'
                        onPointerMove={(event) => {
                          const bounds =
                            svgRef.current?.getBoundingClientRect();
                          if (!bounds) return;
                          const scale = bounds.width / w || 1;
                          setHover({
                            country,
                            x: (event.clientX - bounds.left) / scale,
                            y: (event.clientY - bounds.top) / scale,
                          });
                        }}
                      />
                    ))}
                    {hovered ? (
                      <path
                        d={path(hovered.feature) ?? ""}
                        fill='none'
                        stroke={INK.text}
                        strokeWidth={1.25}
                        vectorEffect='non-scaling-stroke'
                        pointerEvents='none'
                      />
                    ) : null}
                  </g>
                </svg>
                <div
                  style={{
                    position: "absolute",
                    top: 2,
                    right: 2,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    alignItems: "flex-end",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 8,
                      background: INK.surface,
                      boxShadow:
                        "0 0 0 1px rgba(16,24,40,0.10), 0 1px 2px rgba(16,24,40,0.06)",
                      overflow: "hidden",
                    }}
                  >
                    <ZoomButton label='Zoom in' onClick={() => zoomBy(2)}>
                      <path d='M7 2v10M2 7h10' />
                    </ZoomButton>
                    <div style={{ height: 1, background: INK.grid }} />
                    <ZoomButton label='Zoom out' onClick={() => zoomBy(1 / 2)}>
                      <path d='M2 7h10' />
                    </ZoomButton>
                  </div>
                  {zoom.k > 1.01 ? (
                    <button
                      type='button'
                      onClick={reset}
                      style={{
                        border: 0,
                        borderRadius: 6,
                        padding: "3px 8px",
                        background: INK.wash,
                        font: "inherit",
                        fontFamily: INK.font,
                        fontSize: 11.5,
                        color: INK.muted,
                        cursor: "pointer",
                      }}
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
                {hovered && hover ? (
                  <Tooltip
                    x={hover.x}
                    y={hover.y}
                    bounds={{ width: w, height: h }}
                    title={hoveredEntry?.name || hovered.name}
                    rows={[
                      hoveredEntry
                        ? {
                            label: valueLabel,
                            value: `${number(hoveredEntry.value)}${unit}`,
                            color: fillOf(hovered),
                            mark: "square",
                          }
                        : { label: valueLabel, value: "No data" },
                    ]}
                  />
                ) : null}
              </>
            );
          }}
        </PlotArea>
      </div>
    </div>
  );
}

function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const INK = useInk();
  return (
    <button
      type='button'
      aria-label={label}
      onClick={onClick}
      style={{
        width: 30,
        height: 30,
        display: "grid",
        placeItems: "center",
        border: 0,
        padding: 0,
        background: INK.surface,
        cursor: "pointer",
      }}
    >
      <svg
        width='14'
        height='14'
        viewBox='0 0 14 14'
        fill='none'
        stroke={INK.muted}
        strokeWidth='1.5'
        strokeLinecap='round'
        aria-hidden
      >
        {children}
      </svg>
    </button>
  );
}

export default withChartTheme(ChoroplethMap);
