"use client";

import { useState } from "react";
import { ArrowRightIcon, PlusIcon, UploadIcon } from "../../demo/icons";
import { Button, type ButtonProps } from ".";

export function ButtonDemo(preview: Partial<ButtonProps>) {
  const [saving, setSaving] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button {...preview}>Default</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
        <Button variant="link">Learn more</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Add">
          <PlusIcon />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" startIcon={<UploadIcon />}>
          Upload
        </Button>
        <Button endIcon={<ArrowRightIcon />}>Next</Button>
        <Button loading={saving} onClick={() => setSaving(true)}>
          {saving ? "Saving" : "Save"}
        </Button>
        <Button disabled>Disabled</Button>
      </div>
    </div>
  );
}
