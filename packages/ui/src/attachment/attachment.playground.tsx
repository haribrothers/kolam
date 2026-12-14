"use client";

import type { ComponentProps } from "react";
import { Attachment } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { name: "q4-report.pdf", detail: "PDF · 2.4 MB" };

/** One Attachment with exactly the props the docs preview sets. */
export function AttachmentPlayground(props: Partial<ComponentProps<typeof Attachment>>) {
  return <Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" {...props} />;
}
