import {
  ArrowRightIcon,
  CheckIcon,
  DownloadIcon,
  PlusIcon,
  SearchIcon,
} from "@internal/ui/demo/icons";
import type { ComponentType } from "react";
import type { ControlValues, PlaygroundControl } from "@/lib/live-playground/controls";
import type { PreviewIconName } from "./generated-controls";

/** The icons an icon slot can take on the preview, by the name the route carries. */
const icons: Readonly<Record<Exclude<PreviewIconName, "none">, ComponentType>> = {
  "arrow-right": ArrowRightIcon,
  plus: PlusIcon,
  download: DownloadIcon,
  check: CheckIcon,
  search: SearchIcon,
};

/**
 * The props with each icon slot's name swapped for its icon: only a name from the short list
 * becomes an element, and None, or any other name, leaves the slot empty.
 */
export function withIcons(
  controls: readonly PlaygroundControl[],
  values: ControlValues,
): Record<string, unknown> {
  const props: Record<string, unknown> = { ...values };
  for (const control of controls) {
    if (!control.icon || !(control.prop in props)) continue;
    const name = props[control.prop];
    const Icon =
      typeof name === "string" && Object.hasOwn(icons, name)
        ? icons[name as keyof typeof icons]
        : undefined;
    if (Icon) props[control.prop] = <Icon />;
    else delete props[control.prop];
  }
  return props;
}
