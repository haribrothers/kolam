"use client";

import { createContext } from "react";

/** What a block's sample needs to know about the preview page around it. */
export interface PreviewStateValue {
  /** The mode the preview was asked for, or last told to show. */
  mode: "light" | "dark";
  /** Whether an app shell starts expanded, from its cookie. */
  sidebarOpen: boolean;
}

export const PreviewState = createContext<PreviewStateValue>({ mode: "light", sidebarOpen: true });
