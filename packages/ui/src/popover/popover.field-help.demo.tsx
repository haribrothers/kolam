"use client";

import { Input } from "../input";
import { Label } from "../label";
import { Popover, PopoverContent, PopoverTrigger } from ".";

export function PopoverFieldHelpDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2 pt-28">
      <div className="flex items-center gap-1">
        <Label htmlFor="popover-help-key">API key</Label>
        {/* Help that has a link belongs in a popover: a tooltip can't hold anything to click. */}
        <Popover defaultOpen arrow side="top">
          <PopoverTrigger
            variant="ghost"
            size="icon"
            aria-label="About API keys"
            className="rounded-full"
          >
            ?
          </PopoverTrigger>
          <PopoverContent aria-label="About API keys">
            <div className="flex flex-col items-start gap-2">
              <p>
                A key lets your own scripts read and change this workspace. Treat it like a
                password.
              </p>
              <a href="#api-keys" className="text-accent-text underline underline-offset-4">
                How to rotate a key
              </a>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <Input id="popover-help-key" readOnly defaultValue="acme_live_7c1f" />
    </div>
  );
}
