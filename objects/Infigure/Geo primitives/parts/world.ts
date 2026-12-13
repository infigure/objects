import { ALPHA3_BY_NUMERIC } from "./iso-3166";
import { WORLD_110M } from "./world-110m";

/** A country of the world atlas, with the ISO alpha-3 code data matches it by. */
export type Country = {
  id: string;
  code: string;
  name: string;
  feature: GeoJSON.Feature;
};

/** Natural Earth's 1:110m countries, without Antarctica: built in, never fetched. */
export const COUNTRIES: Country[] = WORLD_110M.map(([id, name, geometry]) => ({
  id,
  code: ALPHA3_BY_NUMERIC.get(id) ?? "",
  name,
  feature: { type: "Feature" as const, id, properties: { name }, geometry },
})).filter((country) => country.code !== "ATA");

/** Natural Earth's short names, where they differ from the names data uses. */
export const NAME_ALIASES: Record<string, string> = {
  "united states of america": "united states",
  "dem. rep. congo": "democratic republic of congo",
  "central african rep.": "central african republic",
  "s. sudan": "south sudan",
  "bosnia and herz.": "bosnia and herzegovina",
  "dominican rep.": "dominican republic",
  "eq. guinea": "equatorial guinea",
  "solomon is.": "solomon islands",
  "côte d'ivoire": "cote d'ivoire",
  "timor-leste": "east timor",
  "w. sahara": "western sahara",
  macedonia: "north macedonia",
  eswatini: "eswatini",
};
