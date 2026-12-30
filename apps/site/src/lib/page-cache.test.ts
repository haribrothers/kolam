import { describe, expect, it } from "vitest";
import { pageCacheControl, withFreshPage } from "./page-cache";

const answer = (cacheControl: string | undefined, status = 200) =>
  new Response(status === 304 ? null : "page", {
    status,
    headers: { ETag: '"a"', ...(cacheControl ? { "Cache-Control": cacheControl } : {}) },
  });

describe("a stored page after a deploy", () => {
  it.each([200, 304])("is asked for again before it is used (%i)", async (status) => {
    const fresh = withFreshPage(
      answer("s-maxage=31536000, stale-while-revalidate=2592000", status),
    );
    expect(fresh.headers.get("Cache-Control")).toBe(pageCacheControl);
    expect(fresh.headers.get("ETag")).toBe('"a"');
    expect(fresh.status).toBe(status);
    expect(await fresh.text()).toBe(status === 304 ? "" : "page");
  });

  it.each([
    "private, no-cache, no-store, max-age=0, must-revalidate",
    "public, max-age=300, s-maxage=300",
    "public, max-age=31536000, immutable",
    undefined,
  ])("leaves %s alone", (cacheControl) => {
    const response = answer(cacheControl);
    expect(withFreshPage(response)).toBe(response);
  });
});
