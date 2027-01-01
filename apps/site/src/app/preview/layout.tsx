import type { ReactNode } from "react";
import { previewPendingCss, previewScript } from "@/lib/preview-address";

/** Previews are built with their defaults; what the address asks for is applied in the browser. */
export default function PreviewLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{previewPendingCss}</style>
      <script dangerouslySetInnerHTML={{ __html: previewScript }} />
      {children}
    </>
  );
}
