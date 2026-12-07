import { describe, expect, it } from "vitest";
import {
  addRecent,
  moveHighlight,
  parseRecent,
  recentLimit,
  recentStorageKey,
  removeRecent,
  type SearchEntry,
  searchFieldLabel,
} from "./search";

const entry = (n: number): SearchEntry => ({
  url: `/docs/page-${n}`,
  title: `Page ${n}`,
  group: "docs",
  path: "Docs / Getting started",
});

describe("US-SITE-15 Open docs search from anywhere", () => {
  it("names the field after what it searches; blocks only once they are listed", () => {
    expect(searchFieldLabel(true)).toBe("Search docs, components and blocks");
    expect(searchFieldLabel(false)).toBe("Search docs and components");
  });
});

describe("US-SITE-17 Move through results with the keyboard", () => {
  it("moves across groups in order and wraps at both ends", () => {
    expect(moveHighlight(0, 4, 1)).toBe(1);
    expect(moveHighlight(3, 4, 1)).toBe(0);
    expect(moveHighlight(0, 4, -1)).toBe(3);
    expect(moveHighlight(-1, 4, 1)).toBe(0);
    expect(moveHighlight(-1, 4, -1)).toBe(3);
    expect(moveHighlight(0, 0, 1)).toBe(-1);
  });
});

describe("US-SITE-18 Show recent searches and a clear no-results state", () => {
  it("keeps the last five opened pages under kolam-search-recent, newest first, without repeats", () => {
    expect(recentStorageKey).toBe("kolam-search-recent");
    let recent: SearchEntry[] = [];
    for (let n = 1; n <= 7; n++) recent = addRecent(recent, entry(n));
    expect(recent.map((item) => item.title)).toEqual([
      "Page 7",
      "Page 6",
      "Page 5",
      "Page 4",
      "Page 3",
    ]);
    recent = addRecent(recent, entry(5));
    expect(recent.map((item) => item.title)).toEqual([
      "Page 5",
      "Page 7",
      "Page 6",
      "Page 4",
      "Page 3",
    ]);
    expect(recent).toHaveLength(recentLimit);
  });

  it("removes an entry from history", () => {
    const recent = [entry(1), entry(2), entry(3)];
    expect(removeRecent(recent, "/docs/page-2").map((item) => item.title)).toEqual([
      "Page 1",
      "Page 3",
    ]);
  });

  it("treats cleared or unreadable storage as no history", () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent("not json")).toEqual([]);
    expect(parseRecent('[{"url":1}]')).toEqual([]);
    expect(parseRecent(JSON.stringify([entry(1)]))).toEqual([entry(1)]);
  });
});
