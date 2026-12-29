import { describe, expect, it } from "vitest";
import { themeScript, themeStorageKey } from "../components/site/theme-script";
import { showsLooksPage } from "./looks-page";
import { showsMotionPages } from "./motion-pages";
import {
  currentGroup,
  currentSection,
  type HeaderItem,
  headerLinks,
  headerNav,
  sectionTabs,
  showsOpenStudio,
  showsPreviewChip,
  studioPath,
} from "./site-nav";
import { showsTypePage } from "./type-page";

type Phase = 1 | 2 | 3 | 4 | 5 | 6;

/** The header as it reads: a link by its name, a menu as "Name (its pages)". */
const outline = (items: HeaderItem[]) =>
  items.map((item) =>
    item.kind === "menu"
      ? `${item.label} (${item.pages.map((page) => page.label).join(", ")})`
      : item.label,
  );
const header = (shippedPhase: Phase, environment: "staging" | "production" = "production") =>
  outline(headerNav({ shippedPhase }, environment));
const link = (items: HeaderItem[], label: string) =>
  headerLinks(items).find((entry) => entry.label === label);

describe("US-SITE-07 site header and theme toggle", () => {
  it("has nine items once every phase has shipped: Docs, Components, five menus, Studio and Pricing", () => {
    expect(header(6)).toEqual([
      "Docs",
      "Components",
      "Data (Tables, Charts)",
      "Animation (Motion, Effects, Backgrounds, Interactions)",
      "Styling (Themes, Looks, Type)",
      "Graphics (Icons, Illustrations, Avatars)",
      "Patterns (Blocks, Templates)",
      "Studio",
      "Pricing",
    ]);
  });

  it("gives every menu entry a one-line description and an icon", () => {
    for (const item of headerNav({ shippedPhase: 6 })) {
      if (item.kind !== "menu") continue;
      for (const page of item.pages) {
        expect(page.description, page.label).toMatch(/^[A-Z].*\.$/);
        expect(page.icon, page.label).toBeTruthy();
      }
    }
    const graphics = headerNav({ shippedPhase: 6 }).find((item) => item.label === "Graphics");
    expect(graphics?.kind === "menu" && graphics.pages.map((page) => page.description)).toEqual([
      "One set of names in any icon pack.",
      "Spot pictures for empty, error and success states.",
      "Generated avatars for people without photos.",
    ]);
  });

  it("hides a menu with no page shown, and shows a menu with one page as a plain link named after it", () => {
    // Before phase 3 only Themes is shown of the four menus' pages.
    expect(header(1)).toEqual(["Docs", "Components", "Themes"]);
    expect(header(2)).toEqual(["Docs", "Components", "Themes"]);
    expect(headerNav({ shippedPhase: 2 }).find((item) => item.label === "Themes")?.kind).toBe(
      "link",
    );
    expect(header(3)).toEqual([
      "Docs",
      "Components",
      "Data (Tables, Charts)",
      "Animation (Motion, Effects, Backgrounds, Interactions)",
      "Styling (Themes, Looks, Type)",
      "Graphics (Icons, Illustrations, Avatars)",
    ]);
    expect(header(4)).toContain("Patterns (Blocks, Templates)");
    expect(header(4)).not.toContain("Studio");
    expect(header(5)).toContain("Studio");
    expect(header(5)).not.toContain("Pricing");
    expect(header(6)).toContain("Pricing");
  });

  it("shows the data, motion, effects, looks, icon, block and template pages on staging before their phase ships, and nothing else early", () => {
    const early = [
      "Docs",
      "Components",
      "Data (Tables, Charts)",
      "Animation (Motion, Effects, Backgrounds, Interactions)",
      "Styling (Themes, Looks, Type)",
      "Graphics (Icons, Illustrations, Avatars)",
      "Patterns (Blocks, Templates)",
    ];
    expect(header(1, "staging")).toEqual(early);
    expect(header(2, "staging")).toEqual(early);
    expect(header(6, "staging")).toEqual(header(6, "production"));
  });

  it("puts Data after Components, with Tables and Charts described and linked to their galleries", () => {
    const nav = headerNav({ shippedPhase: 3 });
    const data = nav.find((item) => item.label === "Data");
    expect(nav.indexOf(data as HeaderItem)).toBe(2);
    expect(
      data?.kind === "menu" && data.pages.map((page) => [page.label, page.href, page.icon]),
    ).toEqual([
      ["Tables", "/data/tables", "rows"],
      ["Charts", "/data/charts", "chart-bar"],
    ]);
    expect(data?.kind === "menu" && data.pages.map((page) => page.description)).toEqual([
      "Live data table examples: sort, filter, pin, group and edit.",
      "Area, bar, line, donut, radar and radial charts by type.",
    ]);
    // Type joins Styling, after Looks, now its page ships.
    const styling = nav.find((item) => item.label === "Styling");
    expect(styling?.kind === "menu" && styling.pages.map((page) => page.label)).toEqual([
      "Themes",
      "Looks",
      "Type",
    ]);
  });

  it("marks Data on the Tables and Charts galleries, with tabs between them", () => {
    for (const nav of [headerNav({ shippedPhase: 1 }, "staging"), headerNav({ shippedPhase: 3 })]) {
      expect(currentGroup("/data/tables", nav)).toBe("Data");
      expect(currentGroup("/data/charts", nav)).toBe("Data");
      expect(currentSection("/data/tables", nav)).toBe("/data/tables");
      expect(currentSection("/data/charts", nav)).toBe("/data/charts");
    }
    expect(
      sectionTabs("/data/tables", { shippedPhase: 3 })?.pages.map((page) => page.label),
    ).toEqual(["Tables", "Charts"]);
    expect(sectionTabs("/data/tables", { shippedPhase: 2 })).toBeUndefined();
    expect(sectionTabs("/data/tables", { shippedPhase: 2 }, "staging")?.label).toBe("Data");
  });

  it("links Motion to the preset gallery and Effects to the effects gallery", () => {
    const nav = headerNav({ shippedPhase: 1 }, "staging");
    expect(link(nav, "Motion")?.href).toBe("/motion");
    expect(link(nav, "Effects")?.href).toBe("/effects");
  });

  it("serves the motion and effects pages on staging, and on production once phase 3 ships", () => {
    expect(showsMotionPages("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsMotionPages("production", { shippedPhase: 1 })).toBe(false);
    expect(showsMotionPages("production", { shippedPhase: 2 })).toBe(false);
    expect(showsMotionPages("production", { shippedPhase: 3 })).toBe(true);
  });

  it("hides Open Studio until phase 5, then links it to the Studio page", () => {
    expect(showsOpenStudio({ shippedPhase: 4 })).toBe(false);
    expect(showsOpenStudio({ shippedPhase: 5 })).toBe(true);
    expect(link(headerNav({ shippedPhase: 5 }), "Studio")?.href).toBe(studioPath);
  });

  it("marks the page a path belongs to", () => {
    const nav = headerNav({ shippedPhase: 6 });
    expect(currentSection("/docs", nav)).toBe("/docs");
    expect(currentSection("/docs/installation", nav)).toBe("/docs");
    expect(currentSection("/docs/components", nav)).toBe("/docs/components");
    expect(currentSection("/blocks/hero-sections", nav)).toBe("/blocks");
    expect(currentSection("/", nav)).toBeUndefined();
    expect(currentSection("/docsx", nav)).toBeUndefined();
  });

  const animation = [
    "/motion",
    "/motion/fade-up",
    "/effects",
    "/effects/marquee",
    "/backgrounds",
    "/backgrounds/pulli-field",
    "/interactions",
    "/interactions/ripple",
  ];

  it("lists the four motion pages in the Animation menu, each with a one-line description", () => {
    const menu = headerNav({ shippedPhase: 4 }).find((item) => item.label === "Animation");
    const pages = menu?.kind === "menu" ? menu.pages : [];
    expect(pages.map((page) => page.href)).toEqual([
      "/motion",
      "/effects",
      "/backgrounds",
      "/interactions",
    ]);
    for (const page of pages) expect(page.description).toMatch(/^[A-Z][^.]+\.$/);
  });

  it("marks the group holding the current page: Animation, Styling, Graphics and Patterns", () => {
    for (const nav of [headerNav({ shippedPhase: 1 }, "staging"), headerNav({ shippedPhase: 6 })]) {
      for (const path of animation) {
        expect(currentGroup(path, nav), path).toBe("Animation");
      }
      for (const path of ["/themes", "/looks"])
        expect(currentGroup(path, nav), path).toBe("Styling");
      for (const path of ["/icons", "/illustrations", "/avatars"]) {
        expect(currentGroup(path, nav), path).toBe("Graphics");
      }
      expect(currentSection("/motion/fade-up", nav)).toBe("/motion");
      expect(currentSection("/effects/marquee", nav)).toBe("/effects");
      expect(currentSection("/backgrounds/pulli-field", nav)).toBe("/backgrounds");
      expect(currentSection("/interactions/ripple", nav)).toBe("/interactions");
      expect(currentSection("/illustrations", nav)).toBe("/illustrations");
      // The docs pages stay under Docs.
      for (const path of ["/docs/motion", "/docs/looks", "/docs/icons"]) {
        expect(currentSection(path, nav), path).toBe("/docs");
        expect(currentGroup(path, nav), path).toBeUndefined();
      }
    }
    // Staging shows the block and template galleries first.
    const staging = headerNav({ shippedPhase: 3 }, "staging");
    expect(currentGroup("/blocks", staging)).toBe("Patterns");
    expect(currentGroup("/templates", staging)).toBe("Patterns");
    expect(link(headerNav({ shippedPhase: 3 }), "Blocks")).toBeUndefined();
    const later = headerNav({ shippedPhase: 6 });
    expect(currentGroup("/blocks", later)).toBe("Patterns");
    expect(currentGroup("/templates/saas", later)).toBe("Patterns");
    expect(currentGroup("/docs/components/button", later)).toBeUndefined();
  });

  it("gives a page in a menu section tabs for the menu's shown pages", () => {
    expect(sectionTabs("/icons", { shippedPhase: 3 })?.pages.map((page) => page.label)).toEqual([
      "Icons",
      "Illustrations",
      "Avatars",
    ]);
    expect(sectionTabs("/looks", { shippedPhase: 3 })?.label).toBe("Styling");
    // A menu that shows only one page has no tabs, and neither does a page in no menu.
    expect(sectionTabs("/themes", { shippedPhase: 2 })).toBeUndefined();
    expect(sectionTabs("/changelog", { shippedPhase: 6 })).toBeUndefined();
  });

  it("links Type to the Type page, after Looks, and serves it on staging first", () => {
    expect(showsTypePage("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsTypePage("production", { shippedPhase: 2 })).toBe(false);
    expect(showsTypePage("production", { shippedPhase: 3 })).toBe(true);
    expect(link(headerNav({ shippedPhase: 3 }), "Type")?.href).toBe("/type");
    expect(link(headerNav({ shippedPhase: 2 }), "Type")).toBeUndefined();
    const nav = headerNav({ shippedPhase: 3 });
    expect(currentGroup("/type", nav)).toBe("Styling");
    expect(sectionTabs("/type", { shippedPhase: 3 })?.pages.map((page) => page.label)).toEqual([
      "Themes",
      "Looks",
      "Type",
    ]);
  });

  it("links Looks to the looks showcase and serves it on staging first", () => {
    expect(showsLooksPage("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsLooksPage("production", { shippedPhase: 2 })).toBe(false);
    expect(showsLooksPage("production", { shippedPhase: 3 })).toBe(true);
    expect(link(headerNav({ shippedPhase: 3 }), "Looks")?.href).toBe("/looks");
  });

  it("links Icons, Illustrations and Avatars to their pages", () => {
    const nav = headerNav({ shippedPhase: 3 });
    expect(link(nav, "Icons")?.href).toBe("/icons");
    expect(link(nav, "Illustrations")?.href).toBe("/illustrations");
    expect(link(nav, "Avatars")?.href).toBe("/avatars");
  });
  it("shows the Preview chip until Kolam UI 1.0 is out", () => {
    expect(showsPreviewChip()).toBe(true);
    expect(showsPreviewChip(false)).toBe(true);
    expect(showsPreviewChip(true)).toBe(false);
  });

  it("applies a stored light or dark choice before the page paints", () => {
    expect(themeStorageKey).toBe("kolam-site-theme");
    const set = (stored: string | null) => {
      const attributes: Record<string, string> = {};
      const run = new Function("localStorage", "document", themeScript);
      run(
        { getItem: (key: string) => (key === themeStorageKey ? stored : null) },
        {
          documentElement: {
            setAttribute: (name: string, value: string) => {
              attributes[name] = value;
            },
          },
        },
      );
      return attributes["data-mode"];
    };
    expect(set("dark")).toBe("dark");
    expect(set("light")).toBe("light");
    expect(set(null)).toBeUndefined();
    expect(set("purple")).toBeUndefined();
  });
});
