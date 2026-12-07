import { describe, expect, it } from "vitest";
import {
  type ChangelogRelease,
  changelogFeed,
  changelogFeedPath,
  feedLimit,
  releaseHtml,
} from "./changelog";
import { sampleReleases } from "./changelog-sample";

const site = "https://kolamui.com";

const items = (feed: string) => feed.match(/<item>[\s\S]*?<\/item>/g) ?? [];
const tag = (xml: string, name: string) =>
  new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(xml)?.[1];
const unescapeXml = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

describe("US-SITE-23 Follow releases by RSS", () => {
  it("serves the feed at /changelog/rss.xml", () => {
    expect(changelogFeedPath).toBe("/changelog/rss.xml");
  });

  it("is an RSS 2.0 feed with a channel title, link and description", () => {
    const feed = changelogFeed(sampleReleases, site);
    expect(feed.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"')).toBe(
      true,
    );
    const channel = feed.slice(0, feed.indexOf("<item>"));
    expect(tag(channel, "title")).toBe("Kolam changelog");
    expect(tag(channel, "link")).toBe(`${site}/changelog`);
    expect(tag(channel, "description")).toBeTruthy();
    expect(channel).toContain(`href="${site}/changelog/rss.xml" rel="self"`);
    expect(feed.trimEnd().endsWith("</rss>")).toBe(true);
  });

  it("has one item per release, newest first", () => {
    const feed = changelogFeed(sampleReleases, site);
    expect(items(feed)).toHaveLength(sampleReleases.length);
    expect(items(feed).map((item) => tag(item, "title"))).toEqual(
      sampleReleases.map((release) => release.version),
    );
  });

  it("gives each item its version, its date, a link to its anchor and its entries as HTML", () => {
    const item = items(changelogFeed(sampleReleases, site)).find(
      (entry) => tag(entry, "title") === "0.11.0",
    ) as string;
    expect(tag(item, "link")).toBe(`${site}/changelog#v0.11.0`);
    expect(tag(item, "guid")).toBe(`${site}/changelog#v0.11.0`);
    expect(tag(item, "pubDate")).toBe("Tue, 17 Nov 2026 00:00:00 GMT");
    const html = unescapeXml(tag(item, "description") ?? "");
    expect(html).toContain("<p>Toast rewrite</p>");
    expect(html).toContain(
      "<li><strong>Breaking</strong> Toast moves to a <code>Toaster</code> provider with stacking and swipe to dismiss.</li>",
    );
    expect(html).toContain(
      "<strong>Breaking change.</strong> Run <code>npx kolamui update toast</code>",
    );
  });

  it("writes site links in full and escapes what a release says", () => {
    const release: ChangelogRelease = {
      version: "0.1.0",
      date: "2026-12-01",
      title: "Tabs & <Toast>",
      entries: [
        { type: "new", area: "cli", text: "See [AI & MCP](/docs/ai-mcp) and `a < b`." },
        { type: "fixed", area: "cli", text: "A [bad link](javascript:alert) stays text." },
      ],
    };
    const html = releaseHtml(release, site);
    expect(html).toContain("<p>Tabs &amp; &lt;Toast&gt;</p>");
    expect(html).toContain(`<a href="${site}/docs/ai-mcp">AI &amp; MCP</a>`);
    expect(html).toContain("<code>a &lt; b</code>");
    expect(html).not.toContain("javascript:");
    // The HTML is escaped once more inside the feed, so the feed itself stays well-formed.
    const feed = changelogFeed([release], site);
    expect(feed).not.toMatch(/<description>[^<]*<p>/);
    expect(tag(feed.slice(feed.indexOf("<item>")), "description")).toContain("&lt;p&gt;");
  });

  it("holds the latest 50 releases", () => {
    const many: ChangelogRelease[] = Array.from({ length: 60 }, (_, index) => ({
      version: `0.${index}.0`,
      date: `2026-01-${String((index % 28) + 1).padStart(2, "0")}`,
      title: `Release ${index}`,
      entries: [{ type: "new", area: "components", text: "x" }],
    }));
    const feed = changelogFeed(many, site);
    expect(feedLimit).toBe(50);
    expect(items(feed)).toHaveLength(50);
  });

  it("is a valid feed with no items when nothing has been released", () => {
    const feed = changelogFeed([], site);
    expect(items(feed)).toHaveLength(0);
    expect(feed).toContain("<channel>");
    expect(feed).toContain("</channel>");
    expect(feed).not.toContain("lastBuildDate");
    expect(tag(feed, "title")).toBe("Kolam changelog");
  });
});
