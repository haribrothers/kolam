"use client";

import { useState } from "react";
import { RadioGroup, RadioGroupItem } from ".";

const summaries: Record<string, string> = {
  private: "Only you can open this page.",
  workspace: "All 24 members of Acme can open this page.",
  public: "Anyone on the web can find and open this page.",
};

export function RadioGroupOptionCardsDemo() {
  const [visibility, setVisibility] = useState("workspace");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <p id="radio-group-visibility-label" className="font-medium text-sm">
        Who can see this page
      </p>
      {/* Cards suit a few choices that each need a line of explanation. */}
      <RadioGroup
        aria-labelledby="radio-group-visibility-label"
        variant="cards"
        orientation="horizontal"
        value={visibility}
        onValueChange={setVisibility}
      >
        <RadioGroupItem value="private" label="Private" description="Just you" />
        <RadioGroupItem value="workspace" label="Workspace" description="Everyone at Acme" />
        <RadioGroupItem value="public" label="Public" description="Anyone on the web" />
      </RadioGroup>
      <p role="status" className="text-muted-foreground text-sm">
        {summaries[visibility]}
      </p>
    </div>
  );
}
