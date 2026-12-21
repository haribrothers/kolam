"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../button";
import { KolamStatus } from ".";
import type { KolamStatusProps } from "./styles";

type Status = NonNullable<KolamStatusProps["status"]>;
const words: Record<Status, string> = {
  idle: "Draft saved",
  working: "Publishing",
  done: "Published",
  error: "Couldn't publish",
};

/** A theme being published: the glyph turns while it works, then draws a check or a cross. */
export function KolamStatusDemo() {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const publish = (ok: boolean) => {
    clearTimeout(timer.current);
    setStatus("working");
    timer.current = setTimeout(() => setStatus(ok ? "done" : "error"), 1600);
  };
  return (
    <div className="flex w-80 flex-col items-center gap-3 rounded-card border border-border bg-surface p-6">
      <KolamStatus
        status={status}
        label={status === "idle" ? "" : words[status]}
        data-testid="kolam-status"
      />
      <p className="m-0 font-medium text-foreground text-sm" aria-hidden="true">
        {words[status]}
      </p>
      <div className="flex gap-2">
        <Button size="sm" disabled={status === "working"} onClick={() => publish(true)}>
          Publish
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={status === "working"}
          onClick={() => publish(false)}
        >
          Publish offline
        </Button>
      </div>
    </div>
  );
}
