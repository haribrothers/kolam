"use client";

import { Separator } from ".";

export function SeparatorDemo() {
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-3 text-sm" data-testid="horizontal">
        <span>Account</span>
        <Separator />
        <span>Billing</span>
      </div>
      <nav aria-label="Footer" className="flex h-5 items-center gap-3 text-sm">
        <a href="#docs" className="hover:underline">
          Docs
        </a>
        <Separator orientation="vertical" />
        <a href="#blog" className="hover:underline">
          Blog
        </a>
        <Separator orientation="vertical" />
        <a href="#changelog" className="hover:underline">
          Changelog
        </a>
      </nav>
      <Separator label="or continue with" />
      <div role="toolbar" aria-label="Text" className="flex h-8 items-center gap-2 text-sm">
        <button type="button" className="rounded-control px-2 py-1 hover:bg-hover">
          Bold
        </button>
        <Separator orientation="vertical" decorative={false} />
        <button type="button" className="rounded-control px-2 py-1 hover:bg-hover">
          Link
        </button>
      </div>
    </div>
  );
}
