import { IconProvider } from "@kolamui/icons";
import { lucide } from "@kolamui/icons/lucide";
import { act, cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../src/accordion";
import { Alert } from "../src/alert";
import { Calendar } from "../src/calendar";
import { Checkbox } from "../src/checkbox";
import { CopyButton } from "../src/copy-button";
import { Dialog, DialogContent, DialogTitle } from "../src/dialog";
import { Pagination } from "../src/pagination";
import { type Primitives, PrimitivesProvider } from "../src/primitives";
import { Select, SelectItem } from "../src/select";
import { Toaster, toast } from "../src/toast";

// The project's icon file as `kolam icons use phosphor` leaves it: the same createIcon call, with
// the Phosphor adapter in place of Lucide's. The components themselves are not touched.
vi.mock("../lib/icon/icon", async () => {
  const { createIcon } = await import("@kolamui/icons");
  const { phosphor } = await import("@kolamui/icons/phosphor");
  return { Icon: createIcon({ pack: phosphor }) };
});

// jsdom lacks the pointer-capture and scrolling methods the popups call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(cleanup);

const samples: Record<string, () => ReactElement> = {
  checkbox: () => (
    <>
      <Checkbox label="Weekly digest" defaultChecked />
      <Checkbox label="Terms" error="Accept the terms to go on." invalid />
    </>
  ),
  select: () => (
    <Select placeholder="Choose a plan" aria-label="Plan">
      <SelectItem value="free">Free</SelectItem>
    </Select>
  ),
  accordion: () => (
    <Accordion type="single">
      <AccordionItem value="free">
        <AccordionTrigger>Is it free?</AccordionTrigger>
        <AccordionContent>Yes.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  "dialog close": () => (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Rename project</DialogTitle>
      </DialogContent>
    </Dialog>
  ),
  pagination: () => <Pagination page={2} pageCount={10} />,
  "calendar nav": () => <Calendar />,
  alert: () => (
    <Alert variant="success" title="Saved" onDismiss={() => {}}>
      Your theme is live.
    </Alert>
  ),
  "copy button": () => <CopyButton value="npx kolamui add button" />,
};

/** Every icon in the page, by Kolam name, with the pack that drew it and its markup. */
function icons() {
  return [...document.querySelectorAll<SVGSVGElement>("svg[data-slot=icon]")].map((svg) => ({
    name: svg.getAttribute("data-icon") ?? "",
    pack: svg.getAttribute("data-pack"),
    drawn: svg.querySelector("path, rect, circle, line, polyline, polygon, ellipse") !== null,
    markup: svg.innerHTML,
  }));
}

async function drawn(ui: ReactElement, primitive: Primitives, lucidePack: boolean) {
  const page = <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
  render(lucidePack ? <IconProvider pack={lucide}>{page}</IconProvider> : page);
  // Popups such as the open dialog mount a frame later.
  await act(async () => {});
  const found = icons();
  cleanup();
  return found;
}

describe("US-ICN-04 components draw with the project's pack", () => {
  for (const primitive of ["base-ui", "radix"] as const) {
    for (const [name, sample] of Object.entries(samples)) {
      it(`${name} (${primitive}): every icon is Phosphor's drawing, none blank`, async () => {
        const phosphor = await drawn(sample(), primitive, false);
        expect(phosphor.length, name).toBeGreaterThan(0);
        for (const icon of phosphor) {
          expect(icon.pack, icon.name).toBe("phosphor");
          expect(icon.drawn, icon.name).toBe(true);
        }
        // The same component on Lucide draws the same names with other drawings.
        const lucideIcons = await drawn(sample(), primitive, true);
        expect(lucideIcons.map((icon) => icon.name)).toEqual(phosphor.map((icon) => icon.name));
        phosphor.forEach((icon, index) => {
          expect(lucideIcons[index]?.pack, icon.name).toBe("lucide");
          expect(icon.markup, icon.name).not.toBe(lucideIcons[index]?.markup);
        });
      });
    }

    it(`toast (${primitive}): the variant mark and close button are Phosphor's`, async () => {
      render(
        <PrimitivesProvider value={primitive}>
          <Toaster />
        </PrimitivesProvider>,
      );
      act(() => {
        toast({ title: "Changes saved", variant: "success" });
      });
      expect(await screen.findByText("Changes saved")).toBeInTheDocument();
      const found = icons();
      expect(found.map((icon) => icon.name)).toEqual(expect.arrayContaining(["circle-check", "x"]));
      for (const icon of found) {
        expect(icon.pack, icon.name).toBe("phosphor");
        expect(icon.drawn, icon.name).toBe(true);
      }
    });
  }
});
