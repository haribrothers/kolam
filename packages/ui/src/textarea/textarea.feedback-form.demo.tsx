"use client";

import { useState } from "react";
import { Button } from "../button";
import { Label } from "../label";
import { Textarea } from ".";

const shortest = 20;

export function TextareaFeedbackFormDemo() {
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const tooShort = message.trim().length < shortest;
  const invalid = submitted && tooShort;
  return (
    <form
      noValidate
      className="mx-auto flex w-full max-w-md flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        setSent(!tooShort);
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="textarea-feedback-message" required>
          What could be better?
        </Label>
        <Textarea
          id="textarea-feedback-message"
          required
          minRows={4}
          invalid={invalid}
          aria-describedby={invalid ? "textarea-feedback-error" : undefined}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            setSent(false);
          }}
        />
        {invalid ? (
          <p id="textarea-feedback-error" className="text-danger-text text-xs">
            Write at least {shortest} characters so we can act on it
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Send feedback</Button>
        <p role="status" className="text-muted-foreground text-sm">
          {sent ? "Thanks, we read every message" : null}
        </p>
      </div>
    </form>
  );
}
