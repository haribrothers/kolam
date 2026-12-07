"use client";

import { useCallback, useEffect, useState } from "react";
import {
  defaultPreviewSettings,
  type PreviewSettings,
  readPreviewSettings,
  writePreviewSettings,
} from "@/lib/components/preview-settings";

/**
 * The reader's stored preview choices. `ready` turns true once they are read, so a preview loads
 * once, with the right theme, rather than first with the defaults.
 */
export function usePreviewSettings(): {
  settings: PreviewSettings;
  update: (change: Partial<PreviewSettings>) => void;
  ready: boolean;
} {
  const [settings, setSettings] = useState<PreviewSettings>(defaultPreviewSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSettings(readPreviewSettings());
    setReady(true);
  }, []);

  const update = useCallback((change: Partial<PreviewSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...change };
      writePreviewSettings(next);
      return next;
    });
  }, []);

  return { settings, update, ready };
}
