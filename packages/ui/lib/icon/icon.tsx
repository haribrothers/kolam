"use client";

import { createIcon, type IconMap } from "@kolamui/icons";
import { lucide as pack } from "@kolamui/icons/lucide";

export type { IconName, IconProps, KolamIconName } from "@kolamui/icons";

/**
 * This project's icon settings, from kolam.json: the pack (`iconLibrary`), its style or weight
 * (`iconStyle`) and names drawn with another name's drawing (`iconMap`). `kolam icons use`
 * rewrites these lines, so components never import a pack themselves.
 */
const iconStyle: string | undefined = undefined;
const iconMap: IconMap = {};

/**
 * An icon by Kolam name, drawn by the project's pack: `<Icon name="calendar" />`. 16 px by
 * default (`size` sm 14, lg 20 or a number), in `currentColor`. Without `label` it is decoration
 * and hidden from assistive tech; with one it is an image of that name. A name the pack lacks is
 * drawn by Lucide.
 */
export const Icon = createIcon({ pack, iconStyle, map: iconMap });
