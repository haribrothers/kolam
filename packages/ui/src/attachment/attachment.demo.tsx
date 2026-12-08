"use client";

import { useState } from "react";
import { Attachment } from ".";

/** A small picture inlined as a data URL, so the demo needs no network. */
export const samplePicture =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA4CAIAAADl1OjNAAACI0lEQVR42uXP6U5TQRjG8ec6EAS5C1GB1rYgIqjhSlDpvreUttwIbnHBiEtco6Jxjct9mJ61X9QEQmp7ejozZ+Zkkjf5fZ3/vA+6v7ZJQfdnmxR0f7RJgfu9RQrcby1S4H5tkgL3S5MUuJ+3SIH7aYsUOB8bpMD50CAFzvtNnf35vT8oSBDOfl1PnlP/my2UhfOurqGRaw8385dhv61piHGwQBn2m5puGNcebuaMw35d1Q3fYM447FdV3fAN5ozDflnRDd9gzjjsFxXd8A3mjMN6XtYN12DeOKxnZd3wDeaMw3pa0hDrWv4yrCdFDbEO5i/DelzU0+i1QlmYjwo685waJAhzr0AKzId5UmA+yJMCczcXssR2xYfq32Hez4XDf2f/bGVnwLiXVS3eLotRcQyMu1mlYq1SQHLvgXEno0isWZRI1lUwbqdVONsoSCflMEQ38/8Yt9KyHATVCXgeIvXckc7NVEC9NXWCXIhILdurcyMlpq8TArE7MV/NDOpcT7LzLISG91TMVdLDdHaS/nzehoz9TsyWUqRgtphkNL226o89JSz4DThT2Bhp+vIKO5agAFk34HR+w8eJSxfE+Ge5yL0Bp3LXPE1dXA5oWJmdihswk706aGp1SRbPPgtFN2Amc6XX5Mo5Ffp+8af0BpxMrR+YXF5U7eivYUK4AcfPL5CCiaUEKZhYjJOC8YUYKRhPREnBsXiEFIzF5knBWHSOlL8kkPvXB3oNYwAAAABJRU5ErkJggg==";

const added = [
  { id: "report", name: "q4-report.pdf", detail: "PDF · 2.4 MB" },
  { id: "picture", name: "offsite-sunset.png", kind: "image", src: samplePicture },
  { id: "guide", name: "brand-guide.pdf", progress: 64 },
  { id: "logo", name: "logo-hires.png", kind: "image", error: "Over 10 MB" },
] as const;

export function AttachmentDemo() {
  const [files, setFiles] = useState<readonly (typeof added)[number][]>(added);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="flex flex-wrap items-start gap-2">
        {files.map(({ id, ...file }) => (
          <Attachment
            key={id}
            {...file}
            onRemove={() => setFiles((list) => list.filter((item) => item.id !== id))}
          />
        ))}
      </div>
      {files.length === 0 ? <p className="caption text-muted-foreground">No files added</p> : null}
    </div>
  );
}
