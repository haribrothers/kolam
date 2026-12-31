"use client";

import type { ComponentProp } from "@internal/registry-build/component-docs";
import { type ReactNode, useLayoutEffect, useState } from "react";
import { previewLooks, propParamPrefix } from "@/lib/components/preview-settings";
import { pick, previewPending } from "@/lib/preview-address";
import { BlockPage } from "./block-page";
import { PreviewFrame } from "./preview-frame";

const modes = ["light", "dark"] as const;
const primitives = ["base-ui", "radix"] as const;
const directions = ["ltr", "rtl"] as const;
const views = ["demo", "example", "single", "states"] as const;

/** Whether an app shell was left collapsed. A frame without an origin has no cookies to read. */
function sidebarCollapsed(): boolean {
  try {
    return /(?:^|; )kolam-sidebar-state=collapsed(?:;|$)/.test(document.cookie);
  } catch {
    return false;
  }
}

/**
 * Draws a preview from its address. The built page holds the preview with its defaults, which also
 * works without scripts. When the address asks for nothing else the browser takes that page over as
 * it is, so what plays on arrival plays once. Otherwise it leaves the built page alone, hidden by
 * the preview script, and draws once what was asked.
 */
function Entry({ draw }: { draw: (search: URLSearchParams) => ReactNode }) {
  const [asked] = useState(
    () => typeof window !== "undefined" && (window.location.search !== "" || sidebarCollapsed()),
  );
  const [drawn, setDrawn] = useState(false);
  useLayoutEffect(() => {
    if (drawn || !asked) document.documentElement.removeAttribute(previewPending);
    else setDrawn(true);
  }, [asked, drawn]);
  if (!asked) return <div className="contents">{draw(new URLSearchParams())}</div>;
  if (!drawn) {
    // An empty inner HTML keeps the built page's own while React takes over the rest.
    return (
      <div className="contents" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
    );
  }
  return (
    <div key="asked" className="contents">
      {draw(new URLSearchParams(window.location.search))}
    </div>
  );
}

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
    <Entry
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
    <Entry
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
