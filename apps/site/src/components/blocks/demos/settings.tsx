"use client";

import { Settings01 } from "@internal/ui/blocks/settings-01";
import { ThemeProvider } from "@internal/ui/components/theme-provider";
import { use } from "react";
import { PreviewState } from "../preview-state";

/** The sample starts in the preview's own mode, and starts again when the page around it changes it. */
export function SettingsDemo() {
  const { mode } = use(PreviewState);
  return (
    <ThemeProvider key={mode} defaultMode={mode}>
      <Settings01 />
    </ThemeProvider>
  );
}
