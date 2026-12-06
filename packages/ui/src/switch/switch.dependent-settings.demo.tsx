"use client";

import { useState } from "react";
import { Switch } from ".";

export function SwitchDependentSettingsDemo() {
  const [sharing, setSharing] = useState(true);
  const [comments, setComments] = useState(true);
  const [downloads, setDownloads] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      <Switch
        label="Share with a link"
        description="Anyone with the link can view this page."
        checked={sharing}
        onCheckedChange={setSharing}
      />
      {/* The options under a switch only apply while it is on, so they are disabled when it is off. */}
      <div className="flex flex-col gap-5 border-border border-s ps-4">
        <Switch
          label="Allow comments"
          description="Viewers can leave comments."
          checked={sharing && comments}
          onCheckedChange={setComments}
          disabled={!sharing}
        />
        <Switch
          label="Allow downloads"
          description="Viewers can save a PDF copy."
          checked={sharing && downloads}
          onCheckedChange={setDownloads}
          disabled={!sharing}
        />
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {sharing ? "Link sharing is on" : "Only members can open this page"}
      </p>
    </div>
  );
}
