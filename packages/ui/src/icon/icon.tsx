"use client";

import { createIcon, type IconMap, type IconProps as PackIconProps } from "@kolamui/icons";
import { lucide as pack } from "@kolamui/icons/lucide";

export type { IconName, KolamIconName } from "@kolamui/icons";

/**
 * This project's icon settings, from kolam.json: the pack (`iconLibrary`), its style or weight
 * (`iconStyle`) and names drawn with another name's drawing (`iconMap`). `kolam icons use`
 * rewrites these lines, so components never import a pack themselves.
 */
const iconStyle: string | undefined = undefined;
const iconMap: IconMap = {};

export interface IconProps extends Omit<PackIconProps, "name" | "size" | "label" | "strokeWidth"> {
  /** A Kolam name, such as `calendar` (all of them are in `@kolamui/icons/names.json`). A name the pack lacks is drawn by Lucide. */
  name: PackIconProps["name"];
  /** sm 14 px, md 16 px, lg 20 px, or a number of px. */
  size?: "sm" | "md" | "lg" | number;
  /** The line width of stroke packs, from 1 to 3. Filled drawings ignore it. */
  strokeWidth?: number;
  /** Names the icon for assistive tech. Without it the icon is decoration and hidden. */
  label?: string;
}

const ProjectIcon = createIcon({ pack, iconStyle, map: iconMap });

/**
 * An icon by Kolam name, drawn by the project's pack: `<Icon name="calendar" />`. 16 px by
 * default (`size` sm 14, lg 20 or a number), in `currentColor`. Without `label` it is decoration
 * and hidden from assistive tech; with one it is an image of that name. A name the pack lacks is
 * drawn by Lucide.
 */
export function Icon({ size = "md", strokeWidth = 2, ...props }: IconProps) {
  return <ProjectIcon size={size} strokeWidth={strokeWidth} {...props} />;
}
