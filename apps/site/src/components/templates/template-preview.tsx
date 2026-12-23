"use client";

import { templatePreviewUrl } from "@/lib/templates";
import { TemplateBase } from "./template-routes";
import { templateViews } from "./template-views";

/** One template as an app of its own, at the site's address for its preview. */
export function TemplatePreview({ id }: { id: string }) {
  const View = templateViews[id];
  if (!View) return null;
  return (
    <TemplateBase value={templatePreviewUrl(id)}>
      <View />
    </TemplateBase>
  );
}
