import type { ComponentProps, Ref } from "react";
import { tv } from "tailwind-variants";

export const dismissEffectStyles = tv({
  slots: {
    root: "relative",
    item: "data-leaving:invisible",
    // The pieces fall in perspective, above what follows the item.
    pieces:
      "pointer-events-none absolute inset-0 z-10 overflow-visible [perspective:var(--perspective)]",
  },
});

/** What a ref to the effect can do: dismiss from code, as the button inside does. */
export interface DismissEffectHandle {
  dismiss(): void;
}

export interface DismissEffectProps extends Omit<ComponentProps<"div">, "ref" | "style"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "chindi-strips"
   */
  preset?: "chindi-strips" | "paper-ball" | "torn-note";
  /**
   * How the item goes: cut into strips that fall away, balled up and tossed, or torn in two.
   * @default "shred"
   */
  style?: "shred" | "crumple" | "tear";
  /**
   * How many strips a shred cuts, 4 to 16.
   * @default 8
   */
  strips?: number;
  /**
   * Closes the gap the item leaves once it has gone.
   * @default true
   */
  collapse?: boolean;
  /** Called once the item has gone and the gap has closed: remove it from your list here. */
  onDismissed?: () => void;
  ref?: Ref<DismissEffectHandle>;
}
