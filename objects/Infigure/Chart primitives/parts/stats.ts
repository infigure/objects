import * as d3 from "d3";

/*
 * The statistics the distribution charts share: kernel density estimates,
 * a bandwidth when none is given, and the quantiles a range is drawn from.
 */

const epanechnikov = (bandwidth: number) => (value: number) => {
  const scaled = value / bandwidth;
  return Math.abs(scaled) <= 1 ? (0.75 * (1 - scaled * scaled)) / bandwidth : 0;
};

/** Silverman's rule of thumb, so a density needs no setting to look right. */
export const defaultBandwidth = (values: number[]) => {
  if (values.length < 2) return 1;
  const sorted = [...values].sort((a, b) => a - b);
  const deviation = d3.deviation(sorted) ?? 0;
  const iqr = (d3.quantileSorted(sorted, 0.75) ?? 0) - (d3.quantileSorted(sorted, 0.25) ?? 0);
  const spread = Math.min(deviation, iqr / 1.34) || deviation || Math.abs(sorted[0]) || 1;
  return 0.9 * spread * Math.pow(values.length, -0.2);
};

/** The density of `values` at each of `at`, as [x, density] pairs. */
export const kde = (values: number[], at: number[], bandwidth = defaultBandwidth(values)) => {
  const kernel = epanechnikov(bandwidth > 0 ? bandwidth : 1);
  return at.map((x) => [x, d3.mean(values, (value) => kernel(x - value)) ?? 0] as [number, number]);
};

/** Evenly spaced points across a domain, for drawing a density. */
export const samples = ([low, high]: [number, number], count = 64) =>
  d3.range(count + 1).map((index) => low + ((high - low) * index) / count);

export type Summary = { min: number; p10: number; q1: number; median: number; q3: number; p90: number; max: number; mean: number };

export const summarise = (values: number[]): Summary | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p: number) => d3.quantileSorted(sorted, p) ?? NaN;
  return {
    min: sorted[0],
    p10: q(0.1),
    q1: q(0.25),
    median: q(0.5),
    q3: q(0.75),
    p90: q(0.9),
    max: sorted[sorted.length - 1],
    mean: d3.mean(sorted) ?? NaN,
  };
};

/** Values of each group, in the order groups first appear. */
export const groupValues = (rows: Array<{ group: string; value: number }>) => {
  const groups = new Map<string, number[]>();
  for (const row of rows) {
    const list = groups.get(row.group) ?? [];
    list.push(row.value);
    groups.set(row.group, list);
  }
  return Array.from(groups, ([group, values]) => ({ group, values }));
};
