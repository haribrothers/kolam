import type { SVGProps } from "react";

/** The site's few icons, drawn inline so the site loads no icon library. All are decorative. */

const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  focusable: false,
} as const;

type IconProps = SVGProps<SVGSVGElement>;

export function SearchIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function MonitorIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </svg>
  );
}

export function TabletIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <rect x="4.5" y="2.5" width="15" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </svg>
  );
}

/** An eye, for a Preview tab. */
export function PreviewIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** Angle brackets, for a Code tab. */
export function CodeIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
    </svg>
  );
}

/** A window with a panel down its right side, for showing or hiding a side panel. */
export function PanelRightIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M15 4v16" />
    </svg>
  );
}

/** Two arrows to opposite corners, for opening something at full size. */
export function ExpandIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7" />
    </svg>
  );
}

/** An arrow down onto a tray, for saving a file. */
export function DownloadIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />
    </svg>
  );
}

/** Three sliders, for a panel of settings. */
export function SlidersIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />
    </svg>
  );
}

/** A cross, for closing a panel. */
export function CloseIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function ExternalLinkIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function RssIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M5 11a8 8 0 0 1 8 8M5 4a15 15 0 0 1 15 15" />
      <circle cx="5.5" cy="18.5" r="1.5" />
    </svg>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export function GitHubIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable={false} {...props}>
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

/** The kolam mark: five dots inside one unbroken loop, in the foreground and accent colours. */
export function KolamMark(props: IconProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable={false} {...props}>
      <g className="fill-foreground">
        <circle cx="9" cy="9" r="1.6" />
        <circle cx="23" cy="9" r="1.6" />
        <circle cx="16" cy="16" r="1.6" />
        <circle cx="9" cy="23" r="1.6" />
        <circle cx="23" cy="23" r="1.6" />
      </g>
      <path
        d="M16 3 Q29 3 29 16 Q29 29 16 29 Q3 29 3 16 Q3 3 16 3 M16 3 Q16 16 29 16 Q16 16 16 29 Q16 16 3 16 Q16 16 16 3"
        className="fill-none stroke-accent"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The 404 drawing: the kolam loop left unfinished around its dots. */
export function BrokenLoopArt(props: IconProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable={false} {...props}>
      <g className="fill-faint-foreground">
        {[20, 50, 80].map((y) =>
          [20, 50, 80].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />),
        )}
      </g>
      <path
        d="M50 2 C80 2 98 20 98 50 C98 78 82 94 66 97"
        className="fill-none stroke-accent"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M50 2 C20 2 2 20 2 50 C2 72 14 88 32 95"
        className="fill-none stroke-accent"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="3 7"
      />
    </svg>
  );
}
