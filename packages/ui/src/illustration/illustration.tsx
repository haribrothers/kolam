import type { ComponentProps, ComponentType, ReactNode, SVGProps } from "react";

/** The six spot illustrations. */
export const illustrationNames = [
  "empty-inbox",
  "no-results",
  "success",
  "not-found",
  "offline",
  "welcome",
] as const;

export type IllustrationName = (typeof illustrationNames)[number];

/** Your own art: an SVG component, such as one imported with SVGR, or a drawing from a pack. */
export type IllustrationArt = ComponentType<SVGProps<SVGSVGElement>>;

/** A pack from `kolam illustrations add-pack`: its drawings by name. */
export type IllustrationPack = Readonly<Record<string, IllustrationArt>>;

/**
 * This project's own illustration packs, by pack name. `kolam illustrations add-pack` imports
 * each pack above and rewrites this line, so `<Illustration name="brand/rocket" />` draws it.
 */
const illustrationPacks: Readonly<Record<string, IllustrationPack>> = {};

export interface IllustrationProps
  extends Omit<ComponentProps<"svg">, "children" | "name" | "title" | "src"> {
  /** A built-in drawing (empty-inbox, no-results, success, not-found, offline or welcome), or `<pack>/<name>` from `kolam illustrations add-pack`. */
  name?: IllustrationName | `${string}/${string}`;
  /** Your own art instead of a name: an SVG component or an image URL. An image keeps its colours. */
  src?: IllustrationArt | string;
  /** Width and height in px: 160 by default, 120 inside an EmptyState. Lines stay 2 px at 160 and scale with it. */
  size?: number;
  /** Names it for assistive tech. Without it the illustration is decoration and hidden. */
  title?: string;
}

/** Highlights in the accent colour. */
function Accent({ children }: { children: ReactNode }) {
  return (
    <g data-part="accent" className="text-accent">
      {children}
    </g>
  );
}

/** Lines in the foreground colour. */
function Lines({ children }: { children: ReactNode }) {
  return (
    <g data-part="lines" className="text-foreground">
      {children}
    </g>
  );
}

/** The four pulli dots a kolam is drawn round. */
function Pulli() {
  return (
    <g data-part="pulli" className="text-faint-foreground" fill="currentColor" stroke="none">
      <circle cx="24" cy="44" r="2.5" />
      <circle cx="136" cy="44" r="2.5" />
      <circle cx="24" cy="116" r="2.5" />
      <circle cx="136" cy="116" r="2.5" />
    </g>
  );
}

const drawings: Record<IllustrationName, ReactNode> = {
  "empty-inbox": (
    <>
      <Accent>
        <rect x="66" y="34" width="28" height="18" rx="9" />
      </Accent>
      <Lines>
        <path d="M50 88L58 66H102L110 88V112H50Z" />
        <path d="M50 88H70L74 96H86L90 88H110" />
      </Lines>
    </>
  ),
  "no-results": (
    <>
      <Lines>
        <circle cx="74" cy="74" r="25" />
        <path d="M92 92L112 112" />
      </Lines>
      <Accent>
        <path d="M63 69H85M63 79H79" />
      </Accent>
    </>
  ),
  success: (
    <>
      <Lines>
        <rect x="56" y="44" width="48" height="72" rx="24" />
      </Lines>
      <Accent>
        <path d="M68 81L77 90L94 70" />
      </Accent>
    </>
  ),
  "not-found": (
    <>
      <Accent>
        <path d="M80 44C62 48 55 64 56 80C57 97 67 110 82 116" strokeDasharray="4 6" />
      </Accent>
      <Lines>
        <path d="M80 44C97 45 106 61 106 80C106 98 98 110 88 116" />
      </Lines>
    </>
  ),
  offline: (
    <>
      <Lines>
        <path d="M60 104H102C111 104 116 97 116 90C116 81 109 75 101 76C99 64 90 56 79 56C67 56 58 65 58 77C51 78 46 84 46 91C46 98 52 104 60 104Z" />
      </Lines>
      <Accent>
        <path d="M66 118H76M86 118H96" />
      </Accent>
    </>
  ),
  welcome: (
    <>
      <Lines>
        <path d="M76 40H102V112" />
        <path d="M76 40L94 47V120L76 113Z" />
      </Lines>
      <Accent>
        <path d="M46 122C50 114 57 110 66 112" strokeDasharray="2 6" />
      </Accent>
    </>
  ),
};

const isBuiltIn = (name: string): name is IllustrationName =>
  (illustrationNames as readonly string[]).includes(name);

/** The drawing a `<pack>/<name>` names, when the project has that pack and the pack has it. */
function packDrawing(name: string): IllustrationArt | undefined {
  const slash = name.indexOf("/");
  if (slash < 0) return undefined;
  return illustrationPacks[name.slice(0, slash)]?.[name.slice(slash + 1)];
}

const warned = new Set<string>();

function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** Warns once per name, in development only, that nothing draws it. */
function warnUnknown(name: string): void {
  if (warned.has(name) || !isDevelopment()) return;
  warned.add(name);
  console.warn(
    `Illustration: nothing draws "${name}". Use a built-in name (${illustrationNames.join(", ")}) or add your own with kolam illustrations add-pack.`,
  );
}

/** Forgets which names were warned about, so a test can see the warning again. */
export function resetIllustrationWarnings(): void {
  warned.clear();
}

const named = (title: string | undefined) =>
  title ? ({ role: "img", "aria-label": title } as const) : ({ "aria-hidden": true } as const);

/**
 * A spot illustration for an empty, error or success state, drawn in kolam line style: lines in
 * `foreground`, highlights in `accent` and pulli dots in `faint-foreground`, so it follows every
 * theme and mode. It has no words, so it needs no translation and suits right-to-left pages.
 * `name="<pack>/<name>"` draws one of your own packs and `src` takes one-off art, at the same
 * sizes and with the same rule for assistive tech. A name nothing draws shows nothing.
 */
export function Illustration({
  name,
  src,
  size = 160,
  title,
  className,
  ...props
}: IllustrationProps) {
  if (typeof src === "string") {
    return (
      <img
        data-slot="illustration"
        width={size}
        height={size}
        className={className}
        src={src}
        alt={title ?? ""}
        {...(title ? {} : { "aria-hidden": true })}
      />
    );
  }
  const Art = src ?? (name && !isBuiltIn(name) ? packDrawing(name) : undefined);
  if (Art) {
    return (
      <Art
        data-slot="illustration"
        data-name={name}
        width={size}
        height={size}
        className={className}
        {...named(title)}
        {...props}
      >
        {title ? <title>{title}</title> : null}
      </Art>
    );
  }
  if (!name || !isBuiltIn(name)) {
    if (name) warnUnknown(name);
    return null;
  }
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: it has a title when it is named, and is hidden without one.
    <svg
      data-slot="illustration"
      data-name={name}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...named(title)}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <Pulli />
      {drawings[name]}
    </svg>
  );
}
