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
  searchPlaceholder,
} from "./search";

const entry = (n: number): SearchEntry => ({
  url: `/docs/page-${n}`,
  title: `Page ${n}`,
  group: "docs",
  path: "Docs / Getting started",
});

describe("US-SITE-15 Open docs search from anywhere", () => {
  it("labels the field Search Kolam, whatever the build lists", () => {
    expect(searchFieldLabel).toBe("Search Kolam");
    expect(searchPlaceholder).toBe("Search components, docs, icons, themes…");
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

  it("keeps each recent result's kind and picture, for every group", () => {
    const theme: SearchEntry = {
      url: "/themes?theme=peacock",
      title: "Peacock",
      group: "styling",
      kind: "theme",
      path: "Themes · Teal and blue",
      visual: "peacock",
      swatch: ["#FFFFFF", "#0F172A", "#1F8F8C"],
    };
    const icon: SearchEntry = {
      url: "/icons?icon=calendar",
      title: "calendar",
      group: "icons",
      path: "Icons / Kolam",
      visual: "calendar",
    };
    const font: SearchEntry = {
      url: "/type?font=fraunces",
      title: "Fraunces",
      group: "styling",
      kind: "font",
      path: "Fonts / Serif",
      visual: "fraunces",
      family: "Fraunces Variable",
    };
    const page: SearchEntry = {
      url: "/data/tables",
      title: "Tables",
      group: "pages",
      path: "Pages / Data",
      visual: "rows",
      aka: ["grid"],
    };
    let recent: SearchEntry[] = [];
    for (const each of [page, font, icon, theme]) recent = addRecent(recent, each);
    // The words a page is known by are for matching only; history doesn't keep them.
    const { aka: _, ...pageKept } = page;
    expect(recent).toEqual([theme, icon, font, pageKept]);
    expect(parseRecent(JSON.stringify(recent))).toEqual(recent);
    expect(parseRecent(JSON.stringify([{ ...theme, kind: "zebra" }]))).toEqual([]);
    expect(parseRecent(JSON.stringify([{ ...theme, swatch: ["#fff"] }]))).toEqual([]);
    expect(parseRecent(JSON.stringify([{ ...icon, group: "zebras" }]))).toEqual([]);
  });
});
