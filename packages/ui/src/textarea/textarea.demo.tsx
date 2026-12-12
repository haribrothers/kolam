"use client";

import { useState } from "react";
import { Button } from "../button";
import { Textarea, type TextareaProps } from ".";

export function TextareaDemo(preview: Partial<TextareaProps>) {
  const [sent, setSent] = useState(false);
  return (
    <div className="flex max-w-md flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="textarea-about" className="font-medium text-sm">
          About your project
        </label>
        <Textarea
          id="textarea-about"
          placeholder="Tell us about your project…"
          autoGrow
          maxLength={280}
        />
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(true);
        }}
      >
        <label htmlFor="textarea-message" className="font-medium text-sm">
          Message
        </label>
        <Textarea id="textarea-message" aria-describedby="textarea-hint" {...preview} />
        <p id="textarea-hint" className="text-muted-foreground text-xs">
          Press Cmd or Ctrl + Enter to send.
        </p>
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm">
            Send
          </Button>
          {sent ? (
            <p role="status" className="text-muted-foreground text-sm">
              Sent
            </p>
          ) : null}
        </div>
      </form>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="textarea-summary" className="font-medium text-sm">
          Summary
        </label>
        <Textarea
          id="textarea-summary"
          invalid
          defaultValue="Hi"
          aria-describedby="textarea-summary-error"
        />
        <p id="textarea-summary-error" className="text-danger-text text-xs">
          Write at least 20 characters
        </p>
      </div>
    </div>
  );
}
