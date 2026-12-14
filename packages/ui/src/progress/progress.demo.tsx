"use client";

import { useEffect, useState } from "react";
import { Button } from "../button";
import { Progress, type ProgressProps } from ".";

/** Uploads a file in steps once started, so the bar fills from 0 to 100. */
function Upload() {
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    if (value === null || value >= 100) return;
    const timer = setTimeout(() => setValue((current) => Math.min(100, (current ?? 0) + 8)), 80);
    return () => clearTimeout(timer);
  }, [value]);
  return (
    <div className="flex flex-col gap-3" data-testid="upload">
      <div>
        <Button variant="outline" onClick={() => setValue(0)}>
          Upload logo
        </Button>
      </div>
      {value === null ? null : <Progress value={value} label="Uploading" />}
    </div>
  );
}

export function ProgressDemo(preview: Partial<ProgressProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <Progress value={64} label="Uploading" data-testid="progress-64" {...preview} />
      <Progress value={100} label="Uploaded" />
      <Progress label="Preparing export…" data-testid="progress-indeterminate" />
      <div className="flex flex-col gap-3" data-testid="progress-sizes">
        <Progress value={40} size="sm" aria-label="Small progress" />
        <Progress value={40} size="md" aria-label="Medium progress" />
        <Progress value={40} size="lg" aria-label="Large progress" />
      </div>
      <Progress value={50} segments={4} label="Step 2 of 4" />
      <div className="flex items-center gap-4">
        <Progress variant="circular" value={70} label="Syncing" />
        <Progress variant="circular" label="Loading" />
      </div>
      <Upload />
    </div>
  );
}
