"use client";

import { ArrowRightIcon, PlusIcon, UploadIcon } from "../../demo/icons";
import { Button } from ".";

export function ButtonWithIconsDemo() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="font-medium">Projects</h2>
        <p className="text-muted-foreground text-sm">8 projects in Acme</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" endIcon={<ArrowRightIcon />}>
          View archive
        </Button>
        <Button variant="outline" startIcon={<UploadIcon />}>
          Import
        </Button>
        <Button startIcon={<PlusIcon />}>New project</Button>
      </div>
    </div>
  );
}
