"use client";

import { type ReactNode, useLayoutEffect, useState } from "react";
import { previewPending, sidebarCollapsed } from "@/lib/preview-address";

/**
 * Draws a preview from its address. The built page holds the preview with its defaults, which also
 * works without scripts. When the address asks for nothing else the browser takes that page over as
 * it is, so what plays on arrival plays once. Otherwise it leaves the built page alone, hidden by
 * the preview script, and draws once what was asked.
 */
export function FromAddress({ draw }: { draw: (search: URLSearchParams) => ReactNode }) {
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
