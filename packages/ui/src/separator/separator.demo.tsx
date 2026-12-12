"use client";

import { Separator, type SeparatorProps } from ".";

export function SeparatorDemo(preview: Partial<SeparatorProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-3 text-sm" data-testid="horizontal">
        <span>Account</span>
        <Separator {...preview} />
        <span>Billing</span>
      </div>
      <nav
        aria-label="Footer"
        className="flex h-5 items-center gap-3 text-sm pointer-coarse:h-touch-min"
      >
        <a
          href="#docs"
          className="hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min pointer-coarse:items-center pointer-coarse:justify-center"
        >
          Docs
        </a>
        <Separator orientation="vertical" />
        <a
          href="#blog"
          className="hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min pointer-coarse:items-center pointer-coarse:justify-center"
        >
          Blog
        </a>
        <Separator orientation="vertical" />
        <a
          href="#changelog"
          className="hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min pointer-coarse:items-center pointer-coarse:justify-center"
        >
          Changelog
        </a>
      </nav>
      <Separator label="or continue with" />
      <div
        role="toolbar"
        aria-label="Text"
        className="flex h-8 items-center gap-2 text-sm pointer-coarse:h-touch-min"
      >
        <button
          type="button"
          className="rounded-control px-2 py-1 hover:bg-hover pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min"
        >
          Bold
        </button>
        <Separator orientation="vertical" decorative={false} />
        <button
          type="button"
          className="rounded-control px-2 py-1 hover:bg-hover pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min"
        >
          Link
        </button>
      </div>
    </div>
  );
}
