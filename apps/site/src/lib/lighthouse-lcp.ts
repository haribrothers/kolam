/** The parts of a Lighthouse report the load-time check reads. */
export interface LighthouseReport {
  requestedUrl: string;
  audits: {
    "first-contentful-paint": { numericValue?: number };
    "largest-contentful-paint": { numericValue?: number };
    metrics: {
      details?: {
        items: {
          observedFirstContentfulPaintTs?: number;
          observedLargestContentfulPaintTs?: number;
        }[];
      };
    };
  };
}

export interface PageLcp {
  url: string;
  median: number;
  loads: { lcp: number; corrected: boolean }[];
}

/** Two paints closer than this, in microseconds, are one frame. */
const samePaint = 1000;

/**
 * A load's LCP estimate in milliseconds. When the first and largest paint carry the same timestamp,
 * Lighthouse estimates both alike. Chrome sometimes records that one paint a microsecond apart;
 * Lighthouse then counts every script that ran before it and the estimate jumps by seconds, so the
 * first-paint estimate is used for those loads too.
 */
export function lcpOf({ requestedUrl, audits }: LighthouseReport) {
  const lcp = audits["largest-contentful-paint"].numericValue;
  const fcp = audits["first-contentful-paint"].numericValue;
  if (lcp === undefined) throw new Error(`Lighthouse measured no LCP for ${requestedUrl}.`);
  const times = audits.metrics.details?.items[0];
  const first = times?.observedFirstContentfulPaintTs;
  const largest = times?.observedLargestContentfulPaintTs;
  const apart =
    first === undefined || largest === undefined ? undefined : Math.abs(largest - first);
  if (fcp !== undefined && apart !== undefined && apart > 0 && apart < samePaint) {
    return { lcp: fcp, corrected: true };
  }
  return { lcp, corrected: false };
}

/** Each page's loads and their median, in the order the pages were first loaded. */
export function lcpByPage(reports: LighthouseReport[]): PageLcp[] {
  const pages = new Map<string, PageLcp["loads"]>();
  for (const report of reports) {
    const loads = pages.get(report.requestedUrl) ?? [];
    loads.push(lcpOf(report));
    pages.set(report.requestedUrl, loads);
  }
  return [...pages].map(([url, loads]) => {
    const sorted = loads.map((load) => load.lcp).sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const upper = sorted[middle] ?? Number.NaN;
    const lower = sorted[middle - 1] ?? upper;
    return { url, loads, median: sorted.length % 2 ? upper : (lower + upper) / 2 };
  });
}
