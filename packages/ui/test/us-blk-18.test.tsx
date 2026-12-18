import { primitiveNames } from "@internal/testing";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Features02, type Features02Props } from "../blocks/features-02/features-02";
import { lumen } from "../blocks/features-02/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

let see: (() => void)[] = [];
let reduced = false;

beforeEach(() => {
  see = [];
  reduced = false;
  // Nothing is in view until a test says so.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private readonly run: (entries: unknown[]) => void) {}
      observe(target: Element) {
        see.push(() => this.run([{ target, isIntersecting: true, intersectionRatio: 1 }]));
      }
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  document.documentElement.style.setProperty("--duration-tick", "600ms");
  document.documentElement.style.setProperty("--ease-standard", "cubic-bezier(0.2, 0, 0, 1)");
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("style");
});

const stats = () => [...document.querySelectorAll("dl > div")];
/** What is drawn, as people see it, without the copy for screen readers. */
const drawn = () =>
  stats().map((stat) => {
    const copy = stat.querySelector("dd")?.cloneNode(true) as Element;
    for (const spoken of copy.querySelectorAll(".sr-only")) spoken.remove();
    return copy.textContent;
  });
/** What a screen reader gets. */
const spoken = () =>
  stats().map((stat) => {
    const copy = stat.querySelector("dd")?.cloneNode(true) as Element;
    for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) hidden.remove();
    return copy.textContent;
  });
const final = ["2,400+", "10 min", "99.98%", "4.9 / 5"];

describe.each(primitiveNames)("US-BLK-18 Icon features with a stats row (%s)", (name) => {
  const show = (props: Features02Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Features02 {...props} />
      </PrimitivesProvider>,
    );

  it("shows three features, each with an icon tile and a description", () => {
    show();
    const features = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(features.map((item) => within(item).getByRole("heading").textContent)).toEqual([
      "Set up in ten minutes",
      "Private by default",
      "Share without screenshots",
    ]);
    for (const feature of features) {
      expect(feature.querySelector("[data-slot=features-02-icon] svg")).not.toBeNull();
      expect(feature.querySelector("p")?.textContent?.length).toBeGreaterThan(20);
    }
  });

  it("shows four headline numbers with their labels, in tabular figures", () => {
    show();
    expect(stats().map((stat) => stat.querySelector("dt")?.textContent)).toEqual([
      "teams",
      "average setup",
      "uptime, last 12 months",
      "on G2",
    ]);
    for (const value of document.querySelectorAll("dd")) expect(value).toHaveClass("tabular-nums");
  });

  it("counts up over --duration-tick once the row is seen, and tells only the final numbers", () => {
    show();
    expect(drawn()).toEqual(["0+", "0 min", "0.00%", "0.0 / 5"]);
    expect(spoken()).toEqual(final);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(drawn()[0]).toBe("0+");

    act(() => {
      for (const run of see) run();
    });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    const part = Number(drawn()[0]?.replace(/\D/g, ""));
    expect(part).toBeGreaterThan(0);
    expect(part).toBeLessThan(2400);
    expect(spoken()).toEqual(final);
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(drawn()).toEqual(final);
  });

  it("shows the final numbers at once with reduced motion", () => {
    reduced = true;
    show();
    expect(drawn()).toEqual(final);
  });

  it("takes six features under a heading, and leaves the stats row out", () => {
    const features = [...lumen.features, ...lumen.features].map((feature, index) => ({
      ...feature,
      title: `Feature ${index + 1}`,
    }));
    show({ features, eyebrow: "Features", title: "Everything in one place" });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Everything in one place");
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(6);
    expect(screen.getByText("Features")).toBeVisible();
    expect(document.querySelector("dl")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-18 features-02 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("features-02", ["features-02.tsx", "sample-data.ts"], []));
});
