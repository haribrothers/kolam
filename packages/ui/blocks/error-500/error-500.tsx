"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import { CopyButton } from "../../src/copy-button";
import { EmptyState } from "../../src/empty-state";
import { lumen, type ServiceStatus } from "./sample-data";

export interface Error500Props {
  title?: string;
  description?: string;
  /** What to send to support. Without it the block shows its sample content. */
  errorId?: string;
  /** Tries again. The button waits with a spinner until its promise settles. */
  onRetry?: () => void | Promise<void>;
  /** How the service is doing, on the link to its status page. */
  status?: ServiceStatus;
  /** The status page. Without it there is no link. */
  statusHref?: string;
  className?: string;
}

const dots: Record<ServiceStatus, string> = {
  operational: "bg-success",
  degraded: "bg-warning",
  down: "bg-danger",
};

/**
 * A server error: what happened, an ID for support, a retry that waits for its answer and the
 * service's status. On its own it shows sample content; give it an `errorId` and it shows only what
 * you pass. It is as tall as the window, or as `--page-height` when you set it around the block.
 */
export function Error500({
  title = "Something went wrong on our side",
  description = "Your data is safe. Try again in a minute. If it keeps happening, send us the error ID.",
  onRetry = () => window.location.reload(),
  className,
  ...props
}: Error500Props) {
  const { errorId, status, statusHref } =
    props.errorId === undefined ? { ...lumen, ...props, errorId: lumen.errorId } : props;
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    setRetrying(true);
    try {
      await onRetry();
    } catch {
      // It failed again, which is what the page says already.
    } finally {
      setRetrying(false);
    }
  };
  return (
    <div
      data-slot="error-500"
      className={`flex min-h-(--page-height,100svh) items-center justify-center bg-background p-4 text-foreground ${className ?? ""}`}
    >
      <EmptyState
        variant="error"
        title={title}
        headingLevel={1}
        description={description}
        className="px-0! [&_[data-slot=empty-state-description]]:leading-6 [&_[data-slot=empty-state-icon]]:size-13 [&_[data-slot=empty-state-icon]]:bg-danger-subtle [&_[data-slot=empty-state-icon]]:text-danger-text [&_[data-slot=empty-state-title]]:text-lg"
      >
        <div className="flex basis-full justify-center pb-1">
          <div className="flex items-center gap-1 rounded-control bg-muted py-0.5 ps-2.5 pe-0.5">
            <code className="select-all font-mono text-xs">{errorId}</code>
            <CopyButton value={errorId ?? ""} label="Copy" size="sm" variant="inline" />
          </div>
        </div>
        <Button loading={retrying} onClick={retry}>
          Try again
        </Button>
        {status && statusHref ? (
          <Button
            variant="outline"
            startIcon={
              <span
                data-slot="status-dot"
                aria-hidden="true"
                className={`size-2 rounded-full ${dots[status]}`}
              />
            }
            render={<a href={statusHref} />}
          >
            Status: {status}
          </Button>
        ) : null}
      </EmptyState>
    </div>
  );
}
