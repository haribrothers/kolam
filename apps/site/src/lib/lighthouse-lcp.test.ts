import { describe, expect, it } from "vitest";
import { type LighthouseReport, lcpByPage, lcpOf } from "./lighthouse-lcp";

const report = (fcp: number, lcp: number, apart: number, url = "/themes"): LighthouseReport => ({
  requestedUrl: url,
  audits: {
    "first-contentful-paint": { numericValue: fcp },
    "largest-contentful-paint": { numericValue: lcp },
    metrics: {
      details: {
        items: [
          {
            observedFirstContentfulPaintTs: 5_000_000,
            observedLargestContentfulPaintTs: 5_000_000 + apart,
          },
        ],
      },
    },
  },
});

describe("NFR-PERF-03 LCP from Lighthouse reports", () => {
  it("keeps the estimate when both paints carry the same timestamp", () => {
    expect(lcpOf(report(1371, 1371, 0))).toEqual({ lcp: 1371, corrected: false });
  });

  it("takes the first-paint estimate when one paint is recorded a microsecond apart", () => {
    expect(lcpOf(report(1370, 4282, 1))).toEqual({ lcp: 1370, corrected: true });
  });

  it("still reports a slow page, whether the largest paint comes later or with the first", () => {
    expect(lcpOf(report(1400, 3200, 16_000))).toEqual({ lcp: 3200, corrected: false });
    expect(lcpOf(report(2600, 4300, 1))).toEqual({ lcp: 2600, corrected: true });
  });

  it("fails a load without an LCP", () => {
    const broken = report(1371, 1371, 0);
    broken.audits["largest-contentful-paint"] = {};
    expect(() => lcpOf(broken)).toThrow("Lighthouse measured no LCP for /themes.");
  });

  it("takes the median of each page's loads", () => {
    const pages = lcpByPage([
      report(1370, 1370, 0),
      report(1500, 1500, 0, "/docs"),
      report(1372, 4084, 1),
      report(1371, 2500, 16_000),
    ]);
    expect(pages.map(({ url, median }) => [url, median])).toEqual([
      ["/themes", 1372],
      ["/docs", 1500],
    ]);
  });
});
