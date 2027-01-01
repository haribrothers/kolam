"use client";

import type { ComponentProp } from "@internal/registry-build/component-docs";
import { FromAddress } from "@/components/preview/from-address";
import { previewLooks, propParamPrefix } from "@/lib/components/preview-settings";
import { pick, sidebarCollapsed } from "@/lib/preview-address";
import { BlockPage } from "./block-page";
import { PreviewFrame } from "./preview-frame";

const modes = ["light", "dark"] as const;
const primitives = ["base-ui", "radix"] as const;
const directions = ["ltr", "rtl"] as const;
const views = ["demo", "example", "single", "states"] as const;

function look(search: URLSearchParams, themes: readonly string[]) {
  const chosen = pick(search.get("theme"), themes, "kolam");
  const theme = chosen === "kolam" ? undefined : chosen;
  return {
    theme,
    mode: theme === "high-contrast" ? "light" : pick(search.get("mode"), modes, "light"),
  } as const;
}

export function ComponentPreview({
  item,
  themes,
  typedProps,
}: {
  item: string;
  /** Every theme but Kolam, which is the one without `data-theme`. */
  themes: readonly string[];
  typedProps: readonly ComponentProp[] | undefined;
}) {
  return (
    <FromAddress
      draw={(search) => {
        // The props travel as strings; the frame keeps the ones the Props tab has a control for.
        const props = Object.fromEntries(
          [...search.entries()].filter(([key]) => key.startsWith(propParamPrefix)),
        );
        // Props with no view set show the one instance they apply to, as the Props tab does.
        const view = pick(
          search.get("view"),
          views,
          Object.keys(props).length > 0 ? "single" : "demo",
        );
        return (
          <PreviewFrame
            item={item}
            {...look(search, themes)}
            themes={themes}
            primitives={pick(search.get("primitives"), primitives, "base-ui")}
            view={view === "example" ? "demo" : view}
            example={search.get("example") ?? undefined}
            look={pick(search.get("look"), previewLooks, "flat")}
            props={props}
            typedProps={typedProps}
          />
        );
      }}
    />
  );
}

export function BlockPreview({
  item,
  title,
  rtl,
  themes,
}: {
  item: string;
  title: string;
  rtl: boolean;
  themes: readonly string[];
}) {
  return (
    <FromAddress
      draw={(search) => (
        <BlockPage
          item={item}
          title={title}
          {...look(search, themes)}
          dir={rtl ? pick(search.get("dir"), directions, "ltr") : "ltr"}
          sidebarOpen={!sidebarCollapsed()}
        />
      )}
    />
  );
}
