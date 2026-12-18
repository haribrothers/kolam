"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  defaultPreviewSettings,
  type PreviewSettings,
  readPreviewSettings,
  writePreviewSettings,
} from "@/lib/components/preview-settings";

/**
 * The reader's stored preview choices. `ready` turns true once they are read, so a preview loads
 * once, with the right theme, rather than first with the defaults. `linked` gives the choices the
 * page's address makes: they show over the stored ones, and are stored only once the reader
 * changes something.
 */
export function usePreviewSettings(linked?: () => Partial<PreviewSettings>): {
  settings: PreviewSettings;
  update: (change: Partial<PreviewSettings>) => void;
  ready: boolean;
} {
  const [settings, setSettings] = useState<PreviewSettings>(defaultPreviewSettings);
  const [ready, setReady] = useState(false);

  const fromAddress = useRef(linked);
  useEffect(() => {
    setSettings({ ...readPreviewSettings(), ...fromAddress.current?.() });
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
