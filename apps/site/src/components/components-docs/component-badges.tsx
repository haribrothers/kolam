"use client";

import { Badge } from "@internal/ui/components/badge";
import { focusRing, touchTarget } from "@internal/ui/system/control";
import { ExternalLinkIcon } from "@/components/site/icons";
import { usePreviewSettings } from "./use-preview-settings";

export interface ComponentBadgesProps {
  radix: boolean;
  adaptive: boolean;
  primitiveDocs: { "base-ui"?: string; radix?: string };
}

/**
 * "Base UI", "Radix available", "Adaptive" and "Primitive API ↗", which links to the Base UI or
 * Radix docs for the primitives picked on the index.
 */
export function ComponentBadges({ radix, adaptive, primitiveDocs }: ComponentBadgesProps) {
  const { settings } = usePreviewSettings();
  const apiUrl =
    (settings.primitives === "radix" ? primitiveDocs.radix : undefined) ?? primitiveDocs["base-ui"];
  return (
    <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="About this component">
      <li>
        <Badge variant="outline">Base UI</Badge>
      </li>
      <li>
        {radix ? (
          <Badge variant="outline">Radix available</Badge>
        ) : (
          <Badge variant="secondary">Base UI only</Badge>
        )}
      </li>
      {adaptive ? (
        <li>
          <Badge variant="outline">Adaptive</Badge>
        </li>
      ) : null}
      {apiUrl ? (
        <li>
          <a
            href={apiUrl}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center rounded-badge ${touchTarget} ${focusRing}`}
          >
            <Badge variant="outline">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                Primitive API
                <ExternalLinkIcon className="size-3 shrink-0" />
              </span>
            </Badge>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      ) : null}
    </ul>
  );
}
