import { describe, expect, it } from "vitest";
import { footerColumns, legalLinks, phoneFooterLinks, repositoryUrl } from "./site-nav";

const columns = (shippedPhase: number, showcase = 0) =>
  Object.fromEntries(
    footerColumns({ shippedPhase: shippedPhase as never }, showcase).map((column) => [
      column.title,
      column.links.map((link) => link.label),
    ]),
  );

describe("US-SITE-08 site footer", () => {
  it("has Product, Resources and Community columns once every phase has shipped", () => {
    expect(columns(12, 6)).toEqual({
      Product: ["Components", "Blocks", "Studio", "Pricing"],
      Resources: ["Docs", "Changelog", "Roadmap", "llms.txt"],
      Community: ["GitHub", "Showcase", "Marketplace"],
    });
  });

  it("hides Blocks until phase 4, Studio until 5, Pricing until 6 and Marketplace until 11", () => {
    expect(columns(1, 6)).toEqual({
      Product: ["Components"],
      Resources: ["Docs", "Changelog", "Roadmap", "llms.txt"],
      Community: ["GitHub", "Showcase"],
    });
    expect(columns(4).Product).toEqual(["Components", "Blocks"]);
    expect(columns(5).Product).toEqual(["Components", "Blocks", "Studio"]);
    expect(columns(6).Product).toEqual(["Components", "Blocks", "Studio", "Pricing"]);
    expect(columns(10).Community).not.toContain("Marketplace");
    expect(columns(11).Community).toContain("Marketplace");
  });

  it("hides the Showcase link until six entries are approved", () => {
    expect(columns(12, 5).Community).not.toContain("Showcase");
    expect(columns(12, 6).Community).toContain("Showcase");
  });

  it("links llms.txt and marks GitHub as another site", () => {
    const all = footerColumns({ shippedPhase: 1 }).flatMap((column) => column.links);
    expect(all.find((link) => link.label === "llms.txt")?.href).toBe("/llms.txt");
    const github = all.find((link) => link.label === "GitHub");
    expect(github).toMatchObject({ href: repositoryUrl, external: true });
  });

  it("has one phone row of Docs, Pricing, GitHub and Changelog, Pricing from phase 6", () => {
    const row = (phase: number) =>
      phoneFooterLinks({ shippedPhase: phase as never }).map((link) => link.label);
    expect(row(1)).toEqual(["Docs", "GitHub", "Changelog"]);
    expect(row(6)).toEqual(["Docs", "Pricing", "GitHub", "Changelog"]);
  });

  it("ends with Terms, Privacy and Licence", () => {
    expect(legalLinks.map((link) => [link.label, link.href])).toEqual([
      ["Terms", "/legal/terms"],
      ["Privacy", "/legal/privacy"],
      ["Licence", "/legal/licence"],
    ]);
  });
});
