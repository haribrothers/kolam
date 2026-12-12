"use client";

import { useState } from "react";
import { Badge, type BadgeProps } from ".";

export function BadgeDemo(preview: Partial<BadgeProps>) {
  const [tags, setTags] = useState(["react", "design", "tokens"]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge {...preview}>New</Badge>
        <Badge variant="secondary">Draft</Badge>
        <Badge variant="outline">v1.4</Badge>
        <Badge variant="accent">Beta</Badge>
        <Badge variant="info">Updated</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2" data-testid="invoice-statuses">
        <Badge variant="success">Paid</Badge>
        <Badge variant="warning">Due soon</Badge>
        <Badge variant="danger">Overdue</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="success" dot>
          Live
        </Badge>
        <Badge variant="warning" dot>
          Paused
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge size="sm" variant="secondary" data-testid="badge-sm">
          12
        </Badge>
        <Badge size="md" variant="secondary" data-testid="badge-md">
          12
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {tags.map((tag) => (
          <Badge
            key={tag}
            variant="secondary"
            onRemove={() => setTags((current) => current.filter((t) => t !== tag))}
          >
            {tag}
          </Badge>
        ))}
        {tags.length === 0 ? <p className="text-muted-foreground text-sm">No tags</p> : null}
      </div>
    </div>
  );
}
