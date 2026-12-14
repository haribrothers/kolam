import { describe, expect, it } from "vitest";
import { homeLinks, homeSections, installCommand } from "./content";
import { renderHome, textOf } from "./render";

describe("US-SITE-01 hero install command", () => {
  it("renders the headline as the page's one h1, then the lead, the buttons and the command", () => {
    const markup = renderHome(2);
    expect(markup.match(/<h1[\s>]/g)).toHaveLength(1);
    const text = textOf(markup);
    const order = [
      "The UI kit you copy, theme and own.",
      "Components, blocks and templates for React. One command to add, one file to own.",
      "Get started",
      "Browse components",
      `$ ${installCommand}`,
      "Copy",
    ].map((copy) => text.indexOf(copy));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(installCommand).toBe("npx kolamui@latest init");
  });

  it("links Get started to Installation and Browse components to the component index", () => {
    const markup = renderHome(2);
    expect(markup).toMatch(new RegExp(`href="${homeLinks.installation}"[^>]*>Get started`));
    expect(markup).toContain(`href="${homeLinks.components}"`);
    expect(homeLinks.installation).toBe("/docs/installation");
    expect(homeLinks.components).toBe("/docs/components");
  });

  it("hides the Kolam Studio pill until phase 5, then links it to Studio", () => {
    expect(homeSections({ shippedPhase: 4 }).studioPill).toBe(false);
    expect(textOf(renderHome(4))).not.toContain("Kolam Studio is here");
    const markup = renderHome(5);
    expect(markup).toMatch(
      new RegExp(`href="${homeLinks.studio}"[^>]*>(<[^>]+>)*New(<[^>]+>)*Kolam Studio is here`),
    );
  });

  it("orders the sections hero, name band, components, blocks, Studio, Why Kolam, leaving out hidden ones", () => {
    const ids = (phase: 2 | 4 | 5) =>
      [...renderHome(phase).matchAll(/<section[^>]*aria-labelledby="([\w-]+)"/g)].map(
        (match) => match[1],
      );
    expect(ids(5)).toEqual([
      "home-title",
      "name-title",
      "pieces-title",
      "blocks-title",
      "studio-title",
      "why-title",
    ]);
    expect(ids(4)).toEqual([
      "home-title",
      "name-title",
      "pieces-title",
      "blocks-title",
      "why-title",
    ]);
    expect(ids(2)).toEqual(["home-title", "name-title", "pieces-title", "why-title"]);
  });

  it("renders the phone label Components beside the wide label Browse components", () => {
    const markup = renderHome(2);
    expect(markup).toMatch(
      /max-md:hidden">Browse components<\/span><span class="md:hidden">Components</,
    );
  });
});
