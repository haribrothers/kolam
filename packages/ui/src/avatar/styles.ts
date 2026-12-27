import {
  type AvatarArtStyle,
  artLineColor,
  artStrokeWidth,
  avatarArt,
  chartColors,
} from "@kolamui/icons/avatar";
import {
  Children,
  type ComponentProps,
  createContext,
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { tv } from "tailwind-variants";

export const avatarStyles = tv({
  slots: {
    root: "relative inline-flex shrink-0 select-none items-center justify-center align-middle",
    // The picture and its fallback are clipped to the shape; the status dot sits outside the clip.
    frame: "flex size-full items-center justify-center overflow-hidden",
    image: "size-full object-cover",
    fallback:
      "flex size-full items-center justify-center font-medium text-avatar-foreground leading-none",
    status: "absolute end-0 bottom-0 block rounded-full ring-2 ring-background",
    // Hovered or holding focus, the avatars spread apart by --avatar-spread each (0, none, by
    // default); with reduced motion they stay overlapped.
    group: [
      "isolate flex items-center",
      "[&>*]:transition-[margin] [&>*]:duration-(--duration-base) [&>*]:ease-standard",
    ],
    overflow:
      "relative inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-medium text-muted-foreground leading-none ring-2 ring-background",
  },
  variants: {
    size: {
      xs: {
        root: "size-5 text-[0.5625rem]",
        status: "size-1.5",
        group:
          "-space-x-1 motion-safe:hover:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-1+var(--avatar-spread,0px))] motion-safe:focus-within:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-1+var(--avatar-spread,0px))]",
        overflow: "size-5 text-[0.5625rem]",
      },
      sm: {
        root: "size-6 text-[0.625rem]",
        status: "size-2",
        group:
          "-space-x-1.5 motion-safe:hover:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-1.5+var(--avatar-spread,0px))] motion-safe:focus-within:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-1.5+var(--avatar-spread,0px))]",
        overflow: "size-6 text-[0.625rem]",
      },
      md: {
        root: "size-8 text-xs",
        status: "size-2.5",
        group:
          "-space-x-2 motion-safe:hover:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-2+var(--avatar-spread,0px))] motion-safe:focus-within:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-2+var(--avatar-spread,0px))]",
        overflow: "size-8 text-xs",
      },
      lg: {
        root: "size-10 text-sm",
        status: "size-3",
        group:
          "-space-x-2.5 motion-safe:hover:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-2.5+var(--avatar-spread,0px))] motion-safe:focus-within:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-2.5+var(--avatar-spread,0px))]",
        overflow: "size-10 text-sm",
      },
      xl: {
        root: "size-16 text-xl",
        status: "size-4",
        group:
          "-space-x-4 motion-safe:hover:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-4+var(--avatar-spread,0px))] motion-safe:focus-within:[&>*:not(:last-child)]:me-[calc(var(--spacing)*-4+var(--avatar-spread,0px))]",
        overflow: "size-16 text-xl",
      },
    },
    shape: {
      circle: { frame: "rounded-full" },
      square: { frame: "rounded-badge" },
    },
    tint: {
      0: { fallback: "bg-avatar-1" },
      1: { fallback: "bg-avatar-2" },
      2: { fallback: "bg-avatar-3" },
      none: { fallback: "bg-muted text-muted-foreground [&_svg]:size-3/5" },
      art: { fallback: "bg-muted" },
    },
    // Each presence has its own shape as well as its colour: a filled dot, a half-filled dot and
    // an empty ring, so it never relies on colour alone.
    status: {
      online: { status: "bg-success" },
      away: {
        status:
          "border-[length:var(--avatar-status-border-width,2px)] border-warning bg-linear-to-r from-warning from-50% to-background to-50% rtl:bg-linear-to-l",
      },
      offline: {
        status:
          "border-[length:var(--avatar-status-border-width,2px)] border-faint-foreground bg-background",
      },
    },
    inGroup: {
      true: { root: "ring-2 ring-background" },
    },
  },
  compoundVariants: [
    { inGroup: true, shape: "circle", class: { root: "rounded-full" } },
    { inGroup: true, shape: "square", class: { root: "rounded-badge" } },
  ],
  defaultVariants: { size: "md", shape: "circle" },
});

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface AvatarProps extends Omit<ComponentProps<"span">, "children"> {
  /** The photo. While it loads, or if it fails, the initials show instead. */
  src?: string;
  /** Describes the photo. Defaults to `name`. */
  alt?: string;
  /** The person's or team's name: initials come from it and screen readers hear it. */
  name?: string;
  /** xs 20 · sm 24 · md 32 · lg 40 · xl 64 px. Inside an AvatarGroup, the group's size. */
  size?: AvatarSize;
  /** circle for people, square for teams. */
  shape?: "circle" | "square";
  /** A dot in the corner; screen readers hear it with the name. */
  status?: "online" | "away" | "offline";
  /**
   * What generated art and the tint come from instead of the name, so two people with one name
   * can differ. Defaults to `name`.
   */
  seed?: string;
  /**
   * What shows without a photo, or when it fails to load: the initials (default), or art made
   * from the seed, a kolam pattern or geometric shapes in white on one of the theme's chart colours.
   */
  fallback?: "initials" | "kolam" | "geometric";
  children?: ReactNode;
}

export interface AvatarGroupProps extends ComponentProps<"div"> {
  /** Avatars shown before "+N". */
  max?: number;
  /** The size of every avatar in the group. */
  size?: AvatarSize;
}

const statusWords = { online: "online", away: "away", offline: "offline" } as const;

/** "Meera Iyer" → "MI"; "meera" → "M". */
export function initialsOf(name: string | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = Array.from(words[0] ?? "")[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1] ?? "")[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** The same text always gets the same of the three tints. */
export function tintOf(text: string): 0 | 1 | 2 {
  let hash = 0;
  for (const char of text.trim().toLowerCase()) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return (hash % 3) as 0 | 1 | 2;
}

/**
 * The generated art for a seed: white lines on the chart colour the seed picks. The same seed
 * always draws the same art. It is decoration; the avatar's name comes from `alt` or `name`.
 */
export function avatarArtImage(seed: string, style: AvatarArtStyle): ReactElement {
  const art = avatarArt(seed, style);
  return createElement(
    "svg",
    {
      "data-slot": "avatar-art",
      "data-style": style,
      viewBox: "0 0 64 64",
      "aria-hidden": true,
      className: "size-full",
      fill: "none",
      stroke: artLineColor,
      strokeWidth: artStrokeWidth,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
    createElement("rect", { width: 64, height: 64, style: { fill: chartColors[art.fillIndex] } }),
    ...art.nodes.map((node, index) =>
      createElement(node.tag, {
        key: index,
        ...node.attrs,
        ...(node.dot ? { fill: artLineColor, stroke: "none" } : {}),
      }),
    ),
  );
}

/** The art style a fallback asks for, if it asks for art. */
export function artStyleOf(fallback: AvatarProps["fallback"]): AvatarArtStyle | undefined {
  return fallback === "kolam" || fallback === "geometric" ? fallback : undefined;
}

/** What screen readers hear: the name, and the status in words. */
export function avatarLabel(
  name: string | undefined,
  status: AvatarProps["status"],
): string | undefined {
  if (!name) return status ? statusWords[status] : undefined;
  return status ? `${name}, ${statusWords[status]}` : name;
}

/** The size an AvatarGroup gives the avatars inside it. */
export const AvatarGroupContext = createContext<AvatarSize | null>(null);

export const useGroupSize = () => useContext(AvatarGroupContext);

/** The avatars a group shows, and how many more there are. */
export function splitGroup(children: ReactNode, max: number | undefined) {
  const avatars = Children.toArray(children).filter(isValidElement);
  const limit = max === undefined ? avatars.length : Math.max(0, max);
  return { shown: avatars.slice(0, limit), hidden: Math.max(0, avatars.length - limit) };
}
