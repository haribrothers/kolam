import type { SVGProps } from "react";

/** The homepage's own icons, drawn inline. All are decorative. */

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

/** Points forward: flips in right-to-left text. */
export function ArrowRightIcon({ className = "", ...props }: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} className={`rtl:-scale-x-100 ${className}`} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...stroke} {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
