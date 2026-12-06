"use client";

import { useState } from "react";
import { Label } from "../label";
import { Textarea } from ".";

export function TextareaCharacterLimitDemo() {
  const [bio, setBio] = useState(
    "Product designer at Acme. I write about design systems and small tools.",
  );
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-2">
      <div>
        <Label htmlFor="textarea-limit-bio">Bio</Label>
        <p id="textarea-limit-hint" className="text-muted-foreground text-xs">
          Shown on your public profile.
        </p>
      </div>
      {/* A maxLength shows the count under the field and announces it near the limit. */}
      <Textarea
        id="textarea-limit-bio"
        maxLength={120}
        aria-describedby="textarea-limit-hint"
        value={bio}
        onChange={(event) => setBio(event.target.value)}
      />
    </div>
  );
}
