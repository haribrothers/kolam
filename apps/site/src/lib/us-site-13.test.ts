import { describe, expect, it } from "vitest";
import { editUrl } from "./edit-url";
import { absoluteLinks, llmsFull, llmsIndex, markdownUrl, pageMarkdown } from "./llms";
import { isPageBuilt } from "./release";

const site = "https://kolamui.com";

describe("US-SITE-13 Get every docs page as Markdown and llms.txt", () => {
  it("serves each docs page's Markdown next to it, at <url>.md", () => {
    expect(markdownUrl("/docs/installation")).toBe("/docs/installation.md");
    expect(markdownUrl("/docs")).toBe("/docs.md");
    expect(markdownUrl("/docs/components/button")).toBe("/docs/components/button.md");
  });

  it("starts llms.txt with the title, the summary and the Docs list, linking each page's Markdown", () => {
    const text = llmsIndex({
      docs: [
        { title: "Installation", url: "/docs/installation", summary: "Set up Kolam." },
        { title: "kolam.json", url: "/docs/kolam-json" },
      ],
      components: [
        { title: "Button", url: "/docs/components/button", summary: "variants, sizes, loading" },
      ],
      siteUrl: site,
    });
    expect(text.split("\n").slice(0, 6)).toEqual([
      "# Kolam",
      "",
      "> React components, blocks and themes on Base UI or Radix and Tailwind CSS 4.",
      "",
      "## Docs",
      "",
    ]);
    expect(text).toContain(
      "- [Installation](https://kolamui.com/docs/installation.md): Set up Kolam.",
    );
    expect(text).toContain("- [kolam.json](https://kolamui.com/docs/kolam-json.md)\n");
    expect(text).toContain(
      "## Components\n\n- [Button](https://kolamui.com/docs/components/button.md): variants, sizes, loading",
    );
  });

  it("puts each component's examples on an indented line under it, in the given order", () => {
    const text = llmsIndex({
      docs: [],
      components: [
        {
          title: "Dialog",
          url: "/docs/components/dialog",
          summary: "A modal window.",
          examples: ["Default", "With a form", "All variants"],
        },
        { title: "Marquee", url: "/effects/marquee", summary: "Scrolls content.", examples: [] },
      ],
      siteUrl: site,
    });
    expect(text).toContain(
      "- [Dialog](https://kolamui.com/docs/components/dialog.md): A modal window.\n  Examples: Default, With a form, All variants\n- [Marquee](https://kolamui.com/effects/marquee.md): Scrolls content.\n",
    );
  });

  it("puts every page's Markdown in llms-full.txt, in the order given (sidebar order)", () => {
    const full = llmsFull(["# Introduction\n\nHello.", "# Installation\n\nSteps."]);
    expect(full.startsWith("# Kolam\n\n> React components")).toBe(true);
    expect(full.indexOf("# Introduction")).toBeLessThan(full.indexOf("# Installation"));
  });

  it("leaves a hidden later-phase page out of llms.txt on production", () => {
    const pages = [
      { title: "Installation", url: "/docs/installation", release: "stable", phase: undefined },
      { title: "Figma", url: "/docs/figma", release: "stable", phase: 10 },
    ] as const;
    const built = pages.filter((page) => isPageBuilt(page, "production", { shippedPhase: 2 }));
    const text = llmsIndex({ docs: built, components: [], siteUrl: site });
    expect(text).toContain("[Installation]");
    expect(text).not.toContain("Figma");
  });

  it("writes a page's Markdown with its title, its lead and absolute links", () => {
    const markdown = pageMarkdown({
      title: "Installation",
      description: "Set up Kolam.",
      body: "See [kolam.json](/docs/kolam-json) and [GitHub](https://github.com).",
      siteUrl: site,
    });
    expect(markdown).toBe(
      "# Installation\n\n> Set up Kolam.\n\nSee [kolam.json](https://kolamui.com/docs/kolam-json) and [GitHub](https://github.com).\n",
    );
    expect(absoluteLinks("[a](/x) [b](#y)", site)).toBe("[a](https://kolamui.com/x) [b](#y)");
  });

  it("opens the page's MDX file on GitHub", () => {
    expect(editUrl("installation.mdx")).toBe(
      "https://github.com/haribrothers/kolam/blob/main/apps/site/content/docs/installation.mdx",
    );
  });
});
