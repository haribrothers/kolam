"use client";

import { type ReactNode, useState } from "react";
import { FolderOpen } from ".";

/** What is on each paper: small drawings, so a paper is known by its layout before its words. */
const sheet = "block h-14 w-full shrink-0";

/** Rooms, a door that swings, and a measure along one side. */
export function PlanArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 56" className={`${sheet} fill-none stroke-foreground`}>
      <path d="M4 4H76V44H4Z" className="[stroke-width:2.4]" />
      <path d="M34 4V20M34 32V44M34 26H52M62 26H76" className="[stroke-width:1.8]" />
      <path
        d="M34 20A12 12 0 0 1 22 32H34M52 26A10 10 0 0 0 62 36V26"
        className="stroke-muted-foreground [stroke-width:0.8]"
      />
      <path d="M44 4H64M4 14V32" className="stroke-surface [stroke-width:1.2]" />
      <path
        d="M9 9H18V15H9ZM60 10H71V17H60ZM42 34H50V39H42Z"
        className="stroke-accent [stroke-width:1]"
      />
      <path
        d="M4 51H76M4 48.5V53.5M34 48.5V53.5M76 48.5V53.5"
        className="stroke-chart-2 [stroke-width:0.8]"
      />
    </svg>
  );
}

/** A letterhead, lines with their sums, and the total. */
export function QuoteArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 56" className={sheet}>
      <path d="M4 4H12V12H4Z" className="fill-chart-4" />
      <path
        d="M16 6H38M16 10H30"
        className="stroke-foreground [stroke-linecap:round] [stroke-width:1.6]"
      />
      <path
        d="M4 20H46M4 27H38M4 34H50M66 20H76M64 27H76M67 34H76"
        className="stroke-input [stroke-linecap:round] [stroke-width:2]"
      />
      <path d="M4 41H76" className="stroke-foreground [stroke-width:0.8]" />
      <path
        d="M4 48H18M56 48H76"
        className="stroke-foreground [stroke-linecap:round] [stroke-width:3]"
      />
    </svg>
  );
}

/** Four floor tiles, one of them set at an angle. */
export function TilesArt() {
  const tile = (x: number, y: number, ground: string, mark: string, turn = 0) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-12-12H12V12H-12Z" className={ground} />
      <path d="M0-9C4-4 4-4 9 0C4 4 4 4 0 9C-4 4-4 4-9 0C-4-4-4-4 0-9Z" className={mark} />
      <path
        d="M-12-7A5 5 0 0 0-7-12H-12ZM12-7A5 5 0 0 1 7-12H12ZM-12 7A5 5 0 0 1-7 12H-12ZM12 7A5 5 0 0 0 7 12H12Z"
        className={mark}
      />
    </g>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 80 56" className={sheet}>
      {tile(16, 15, "fill-chart-3", "fill-surface")}
      {tile(42, 15, "fill-accent", "fill-surface")}
      {tile(16, 41, "fill-chart-4", "fill-surface")}
      {tile(42, 41, "fill-muted", "fill-chart-2")}
      {tile(65, 31, "fill-accent", "fill-surface", 14)}
    </svg>
  );
}

/** A form with a round stamp across its lines. */
export function PermitArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 56" className={sheet}>
      <path d="M22 5H58" className="stroke-foreground [stroke-linecap:round] [stroke-width:2.4]" />
      <path
        d="M4 15H76M4 22H70M4 29H76M4 36H34M4 49H26"
        className="stroke-input [stroke-linecap:round] [stroke-width:1.6]"
      />
      <g
        transform="translate(57 38) rotate(-14)"
        className="fill-none stroke-chart-2 [stroke-linecap:round] [stroke-linejoin:round]"
      >
        <circle r="15" className="[stroke-width:1.8]" />
        <circle r="11.5" className="[stroke-dasharray:1.5_2] [stroke-width:0.9]" />
        <path d="M-5.5 0.5L-1.5 4.5L6-4" className="[stroke-width:2.6]" />
      </g>
    </svg>
  );
}

const papers: { id: string; title: string; text: string; content: ReactNode }[] = [
  { id: "plan", title: "Floor plan", text: "Second draft", content: <PlanArt /> },
  { id: "quote", title: "Quote", text: "₹3,84,000", content: <QuoteArt /> },
  { id: "tiles", title: "Tile samples", text: "Athangudi", content: <TilesArt /> },
  { id: "permit", title: "Permit", text: "To 31 March", content: <PermitArt /> },
  {
    id: "photos",
    title: "Before work",
    text: "Eleven photos",
    content: (
      <img src="/samples/images/room.webp" alt="" className="h-14 w-full shrink-0 object-cover" />
    ),
  },
];

export function FolderOpenDemo() {
  const [chosen, setChosen] = useState<string>();
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <FolderOpen
        label="House on Lake Road"
        items={papers}
        onSelect={({ title }) => setChosen(title)}
      />
      <p aria-live="polite" className="m-0 min-h-5 text-muted-foreground text-sm">
        {chosen ? `Opened “${chosen}”` : "Five papers, last changed on Monday"}
      </p>
    </div>
  );
}
