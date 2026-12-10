import type { ComponentType, SVGProps } from "react";
import type { KolamIconName } from "./data";

/** What every drawing gets from `<Icon>`: the size in px, the line width and the pack style. */
export interface DrawingProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "children"> {
  size: number;
  strokeWidth: number;
  /** The pack's style or weight from `iconStyle` in kolam.json, such as Phosphor's `bold`. */
  iconStyle?: string | undefined;
}

/** One icon as a pack draws it. */
export type Drawing = ComponentType<DrawingProps>;

/** A pack adapter: Kolam names to that pack's drawings. */
export interface IconPack {
  /** `lucide`, `phosphor`… or the custom pack's own name. */
  readonly id: string;
  /** The name the docs and warnings use, such as "Phosphor". */
  readonly label: string;
  /** Whether its drawings are lines whose width `strokeWidth` changes. */
  readonly stroke: boolean;
  /** Its drawings by name. A name it lacks falls back to `fallback`, then to Lucide. */
  readonly drawings: Readonly<Partial<Record<string, Drawing>>>;
  /** For a custom pack: the pack used for names it doesn't have. */
  readonly fallback?: IconPack;
}

/** `iconMap` in kolam.json: a Kolam name drawn with another name's drawing. */
export type IconMap = Readonly<Partial<Record<KolamIconName | (string & {}), string>>>;

/** A project's icon settings: its pack, its `iconStyle` and its `iconMap`. */
export interface IconSettings {
  pack?: IconPack | undefined;
  iconStyle?: string | undefined;
  map?: IconMap | undefined;
}
