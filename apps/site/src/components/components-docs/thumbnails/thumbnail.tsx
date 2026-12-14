import type { ReactNode } from "react";
import { buttonsAndText, choicesAndPickers } from "./scenes-a";
import { dataDisplay, fallback, feedback, layout, navigation, overlays } from "./scenes-b";
import { chat } from "./scenes-c";

/** Every component's drawing, by registry item name. */
export const thumbnails: Record<string, () => ReactNode> = {
  ...buttonsAndText,
  ...choicesAndPickers,
  ...overlays,
  ...navigation,
  ...dataDisplay,
  ...feedback,
  ...layout,
  ...chat,
};

/**
 * A component's card picture: its component drawn near real size and cropped, plain markup in the
 * theme's tokens, so nothing loads per card. The card around it is the `thumb` group: hovering or
 * focusing the card plays the drawing's one action.
 */
export function ComponentThumbnail({ name }: { name: string }) {
  const draw = thumbnails[name] ?? fallback;
  return (
    <div
      aria-hidden="true"
      data-testid="component-thumbnail"
      data-thumbnail={thumbnails[name] ? name : "fallback"}
      className="relative h-40 overflow-hidden bg-background-sunken bg-[radial-gradient(circle,var(--border)_1px,transparent_1.2px)] bg-size-[16px_16px] bg-position-[8px_8px] text-foreground"
    >
      {draw()}
    </div>
  );
}
