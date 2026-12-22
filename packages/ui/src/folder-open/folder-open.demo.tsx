"use client";

import { useState } from "react";
import { FolderOpen } from ".";

const papers = [
  { id: "plan", title: "Floor plan, second draft", text: "Kitchen moved to the east wall." },
  { id: "quote", title: "Quote from Teak & Loom", text: "₹3,84,000 with fitting." },
  { id: "tiles", title: "Tile samples", text: "Athangudi, indigo and brick red." },
  { id: "permit", title: "Balcony permit", text: "Valid to 31 March." },
  { id: "photos", title: "Photos before work", text: "Eleven, taken on Sunday." },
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
