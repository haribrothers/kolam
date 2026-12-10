import type { ComponentProps, ReactNode } from "react";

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

export interface IllustrationProps
  extends Omit<ComponentProps<"svg">, "children" | "name" | "title"> {
  /** Which illustration: empty-inbox, no-results, success, not-found, offline or welcome. */
  name: IllustrationName;
  /** Width and height in px. Default 160; lines stay 2 px at 160 and scale with it. */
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

/**
 * A spot illustration for an empty, error or success state, drawn in kolam line style: lines in
 * `foreground`, highlights in `accent` and pulli dots in `faint-foreground`, so it follows every
 * theme and mode. It has no words, so it needs no translation and suits right-to-left pages.
 */
export function Illustration({ name, size = 160, title, className, ...props }: IllustrationProps) {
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
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <Pulli />
      {drawings[name]}
    </svg>
  );
}
