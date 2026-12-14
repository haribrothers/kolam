"use client";

import type { ComponentProp } from "@internal/registry-build/component-docs";
import { exampleControls } from "@internal/ui/controls";
import { demos } from "@internal/ui/demos";
import { examples } from "@internal/ui/examples";
import { playgrounds } from "@internal/ui/playgrounds";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { states } from "@internal/ui/states";
import { type ComponentType, useEffect, useMemo, useRef, useState } from "react";
import {
  declaredControls,
  playgroundControls,
  playgroundProps,
  singleValues,
  tunedExample,
} from "@/lib/components/example-props";
import { generatedExampleControls } from "@/lib/components/generated-controls";
import { withIcons } from "@/lib/components/preview-icons";
import { previewMessageVersion, readPreviewState } from "@/lib/components/preview-messages";
import type { PreviewLook, PreviewView } from "@/lib/components/preview-settings";
import { statesLayoutCss, statesSheetAttribute } from "@/lib/components/states-layout";

/** What the page can change in place, without a reload. */
interface FrameState {
  seq: number;
  theme: string | undefined;
  mode: "light" | "dark";
  look: PreviewLook;
  view: PreviewView;
  /** `p.<prop>` values as strings, checked against the Props tab's controls. */
  props: Readonly<Record<string, string>>;
}

export function PreviewFrame({
  item,
  mode,
  theme,
  themes,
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
  /** Every theme the page may switch to by message; Kolam is the one without `data-theme`. */
  themes: readonly string[];
  primitives: Primitives;
  /** `states` for the cross-component checks; `single` for the Props tab's one instance. */
  view?: "demo" | "single" | "states";
  /** One of the item's extra examples, or `all-variants`; the main demo when missing or unknown. */
  example?: string | undefined;
  /** The look the example is drawn in; Flat leaves `data-look` off. */
  look?: PreviewLook;
  /** `p.<prop>` query values; only the props the Props tab's controls set are used. */
  props?: Readonly<Record<string, string>>;
  /** The component's typed props, which the Props tab's generated controls are built from. */
  typedProps?: readonly ComponentProp[];
}) {
  const [state, setState] = useState<FrameState>(() => ({
    seq: 0,
    theme,
    mode,
    look,
    view: view === "single" ? "single" : "example",
    props: Object.fromEntries(
      Object.entries(props).map(([key, value]) => [key.replace(/^p\./, ""), value]),
    ),
  }));
  const [ready, setReady] = useState(false);
  const announced = useRef(false);

  // The docs page's "All variants" example is the component's states sheet.
  const sheet = view === "states" || example === "all-variants";
  const extra = example ? examples[item]?.[example] : undefined;
  const Demo = (sheet ? states[item] : (extra ?? demos[item])) as
    | ComponentType<Record<string, unknown>>
    | undefined;
  const playground = view === "states" ? undefined : playgrounds[item];
  const Playground = playground?.Playground as ComponentType<Record<string, unknown>> | undefined;
  const single = state.view === "single" && Playground !== undefined;

  // The Props tab's controls: the example's declared ones merged with the generated ones.
  const controls = useMemo(() => {
    const tuned = tunedExample(
      declaredControls(exampleControls[item], example ?? "default"),
      generatedExampleControls(item, typedProps, playground?.defaults),
    );
    return { tuned, list: tuned ? playgroundControls(tuned.controls) : [] };
  }, [item, example, typedProps, playground]);
  // Each prop is checked against its control as a query value is: anything else is dropped.
  const search = useMemo(
    () =>
      Object.fromEntries(Object.entries(state.props).map(([key, value]) => [`p.${key}`, value])),
    [state.props],
  );
  const values = single ? singleValues(controls.tuned, controls.list, search) : {};

  // Theme, mode, look, view and props come from the page by message, from its own window only.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (window.parent === window || event.source !== window.parent) return;
      if (event.origin !== window.location.origin) return;
      const next = readPreviewState(event.data, ["kolam", ...themes]);
      if (!next) return;
      setState((current) => {
        // An older state than the one shown came late; the newer one stands.
        if (next.seq <= current.seq) return current;
        const nextTheme = next.theme === "kolam" ? undefined : next.theme;
        return {
          seq: next.seq,
          theme: nextTheme,
          mode: nextTheme === "high-contrast" ? "light" : next.mode,
          look: next.look,
          view: next.view,
          props: Object.fromEntries(
            Object.entries(next.props).map(([key, value]) => [key, String(value)]),
          ),
        };
      });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [themes]);

  // Popups render at the end of <body>, outside <main>, so the mode and theme go on <html> too.
  // The look goes on <body>, which paints the page's ground, as a project's look block does.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-mode", state.mode);
    if (state.theme) html.setAttribute("data-theme", state.theme);
    else html.removeAttribute("data-theme");
    if (state.look === "flat") document.body.removeAttribute("data-look");
    else document.body.setAttribute("data-look", state.look);
    setReady(true);
    if (window.parent === window) return;
    // The page shows this frame once it says it is ready, then hears back after each state.
    if (!announced.current) {
      announced.current = true;
      window.parent.postMessage(
        {
          type: "kolam:preview-ready",
          v: previewMessageVersion,
          item,
          example: example ?? "default",
          primitives,
        },
        window.location.origin,
      );
    } else if (state.seq > 0) {
      window.parent.postMessage(
        { type: "kolam:preview-applied", v: previewMessageVersion, seq: state.seq },
        window.location.origin,
      );
    }
  }, [state, item, example, primitives]);

  if (!Demo) return null;
  return (
    <main
      data-mode={state.mode}
      data-theme={state.theme}
      data-look={state.look === "flat" ? undefined : state.look}
      data-ready={ready ? "" : undefined}
      data-seq={state.seq}
      // Named, so the frame's main landmark stays distinct from the page around a docs preview.
      aria-labelledby="preview-title"
      // A look's own ground, such as Glass's soft colour field, shows behind the example.
      className="min-h-screen bg-(--background) p-(--space-8) text-(--foreground) data-look:[background:var(--look-backdrop,var(--background))]"
    >
      <h1 id="preview-title" className="sr-only">
        {view === "states" ? `${item} states` : `${item} preview`}
      </h1>
      <PrimitivesProvider value={primitives}>
        {single && Playground && playground ? (
          // The one instance sits in the middle of the stage, as a component on its own reads.
          <div
            data-single-instance=""
            className="flex min-h-[calc(100dvh-2*var(--space-8))] flex-col items-center justify-center"
          >
            <Playground
              {...withIcons(controls.list, playgroundProps(playground.defaults, values))}
            />
          </div>
        ) : sheet && view !== "states" ? (
          // The docs page's "All variants" lays its panels out by the stage's width.
          <div {...{ [statesSheetAttribute]: "" }}>
            <style>{statesLayoutCss()}</style>
            <Demo />
          </div>
        ) : (
          <Demo />
        )}
      </PrimitivesProvider>
    </main>
  );
}
