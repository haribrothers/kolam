"use client";

import { TagsInput, type TagsInputProps } from ".";

export function TagsInputDemo(preview: Partial<TagsInputProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="tags-input-demo-topics" className="font-medium text-sm">
          Topics
        </label>
        <TagsInput
          id="tags-input-demo-topics"
          defaultValue={["react", "tailwind"]}
          suggestions={["motion", "design systems", "accessibility", "typescript"]}
          {...preview}
        />
        <p className="caption text-muted-foreground">Press Enter or type a comma to add a topic.</p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="tags-input-demo-labels" className="font-medium text-sm">
          Labels
        </label>
        <TagsInput
          id="tags-input-demo-labels"
          max={3}
          defaultValue={["ui", "docs"]}
          validate={(tag) => (/^[a-z-]+$/.test(tag) ? null : "Use lowercase letters and dashes")}
        />
      </div>

      <TagsInput aria-label="Small" size="sm" defaultValue={["sm"]} />
    </div>
  );
}
