"use client";

import type { ComponentProp } from "@internal/registry-build/component-docs";
import { exampleControls } from "@internal/ui/controls";
import { demos } from "@internal/ui/demos";
import { examples } from "@internal/ui/examples";
import { playgrounds } from "@internal/ui/playgrounds";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { states } from "@internal/ui/states";
import { type ComponentType, useEffect, useState } from "react";
import {
  changedProps,
  exampleValues,
  playgroundControls,
  playgroundProps,
  showsSingleInstance,
  tunedExample,
} from "@/lib/components/example-props";
import { generatedExampleControls } from "@/lib/components/generated-controls";
import { withIcons } from "@/lib/components/preview-icons";
import type { PreviewLook } from "@/lib/components/preview-settings";
import { statesLayoutCss, statesSheetAttribute } from "@/lib/components/states-layout";

export function PreviewFrame({
  item,
  mode,
  theme,
  primitives,
  view = "demo",
  example,
  look = "flat",
  props = {},
  typedProps = [],
}: {
  item: string;
  mode: "light" | "dark";
  theme: string | undefined;
  primitives: Primitives;
  view?: "demo" | "states";
  /** One of the item's extra examples, or `all-variants`; the main demo when missing or unknown. */
  example?: string | undefined;
  /** The look the example is drawn in; Flat leaves `data-look` off. */
  look?: PreviewLook;
  /** `p.<prop>` query values; only the props the example's controls declare are used. */
  props?: Readonly<Record<string, string>>;
  /** The component's typed props, which the main demo's generated Props controls are built from. */
  typedProps?: readonly ComponentProp[];
}) {
  // The docs page's "All variants" example is the component's states sheet.
  const sheet = view === "states" || example === "all-variants";
  const extra = example ? examples[item]?.[example] : undefined;
  const Demo = (sheet ? states[item] : (extra ?? demos[item])) as
    | ComponentType<Record<string, unknown>>
    | undefined;
  const declared = sheet ? undefined : exampleControls[item]?.[extra ? (example ?? "") : "default"];
  const playground = sheet || extra ? undefined : playgrounds[item];
  // The main demo's declared controls, with generated ones for the props it leaves to its
  // component, starting from its playground's own values.
  const tuned = tunedExample(
    declared,
    sheet || extra ? undefined : generatedExampleControls(item, typedProps, playground?.defaults),
  );
  const controls = tuned ? playgroundControls(tuned.controls) : [];
  // A declared prop takes every value; the root component takes a generated prop only once the
  // reader changed it, so at the defaults it renders exactly as written.
  const values = exampleValues(tuned, controls, props);
  // Once a prop differs from its default, the stage shows one instance with exactly those props.
  const single =
    playground && showsSingleInstance("default", true, changedProps(controls, values))
      ? playground
      : undefined;
  const Playground = single?.Playground as ComponentType<Record<string, unknown>> | undefined;
  const [ready, setReady] = useState(false);

  // Popups render at the end of <body>, outside <main>, so the mode and theme go on <html> too.
  // The look goes on <body>, which paints the page's ground, as a project's look block does.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-mode", mode);
    if (theme) html.setAttribute("data-theme", theme);
    else html.removeAttribute("data-theme");
    if (look === "flat") document.body.removeAttribute("data-look");
    else document.body.setAttribute("data-look", look);
    setReady(true);
  }, [mode, theme, look]);

  if (!Demo) return null;
  return (
    <main
      data-mode={mode}
      data-theme={theme}
      data-look={look === "flat" ? undefined : look}
      data-ready={ready ? "" : undefined}
      // Named, so the frame's main landmark stays distinct from the page around a docs preview.
      aria-labelledby="preview-title"
      // A look's own ground, such as Glass's soft colour field, shows behind the example.
      className="min-h-screen bg-(--background) p-(--space-8) text-(--foreground) data-look:[background:var(--look-backdrop,var(--background))]"
    >
      <h1 id="preview-title" className="sr-only">
        {view === "states" ? `${item} states` : `${item} preview`}
      </h1>
      <PrimitivesProvider value={primitives}>
        {sheet && view !== "states" ? (
          // The docs page's "All variants" lays its panels out by the stage's width.
          <div {...{ [statesSheetAttribute]: "" }}>
            <style>{statesLayoutCss()}</style>
            <Demo />
          </div>
        ) : single && Playground ? (
          // The one instance sits in the middle of the stage, as a component on its own reads.
          <div
            data-single-instance=""
            className="flex min-h-[calc(100dvh-2*var(--space-8))] flex-col items-center justify-center"
          >
            <Playground {...withIcons(controls, playgroundProps(single.defaults, values))} />
          </div>
        ) : (
          <Demo {...withIcons(controls, values)} />
        )}
      </PrimitivesProvider>
    </main>
  );
}
