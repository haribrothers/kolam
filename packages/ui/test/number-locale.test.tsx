import { act, cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BarList } from "../src/bar-list";
import { DonutChart } from "../src/chart";
import { NumberRoll } from "../src/number-roll";
import { implementations as sliders } from "../src/slider";
import { StatCard } from "../src/stat-card";

const NumberFormat = Intl.NumberFormat;

/** A browser whose own locale is `locale`: what `Intl` uses when it is given none. */
function browserIn(locale: string) {
  vi.spyOn(Intl, "NumberFormat").mockImplementation(
    class extends NumberFormat {
      constructor(given?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(given ?? locale, options);
      }
    } as unknown as typeof Intl.NumberFormat,
  );
  vi.spyOn(Number.prototype, "toLocaleString").mockImplementation(function (
    this: number,
    given?: Intl.LocalesArgument,
    options?: Intl.NumberFormatOptions,
  ) {
    return new NumberFormat(given ?? locale, options).format(this.valueOf());
  });
}

const { "base-ui": BaseSlider, radix: RadixSlider } = sliders;

const cases: [string, ReactElement][] = [
  ["Slider on Base UI", <BaseSlider key="b" aria-label="A" max={999_999} defaultValue={371_580} />],
  [
    "Slider on Radix",
    <RadixSlider key="r" aria-label="A" max={999_999} defaultValue={[371_580]} />,
  ],
  ["StatCard", <StatCard key="s" label="Revenue" value={371_580} />],
  ["NumberRoll", <NumberRoll key="n" value={371_580} />],
  ["BarList", <BarList key="l" data={[{ name: "Search", value: 371_580 }]} />],
  [
    "DonutChart",
    <DonutChart key="d" title="Visits" legendValues data={[{ name: "Search", value: 371_580 }]} />,
  ],
];

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  document.body.replaceChildren();
});

describe("numbers in the visitor's locale", () => {
  for (const [name, element] of cases) {
    it(`${name} takes over the server's page without a clash, then writes numbers their way`, async () => {
      browserIn("en-US");
      const box = document.createElement("div");
      document.body.append(box);
      box.innerHTML = renderToString(element);
      expect(box.textContent).toContain("371,580");

      browserIn("en-IN");
      const clash = vi.fn();
      const root = await act(async () => hydrateRoot(box, element, { onRecoverableError: clash }));
      expect(clash).not.toHaveBeenCalled();
      expect(box.textContent).toContain("3,71,580");
      expect(box.textContent).not.toContain("371,580");
      act(() => root.unmount());
    });
  }
});
