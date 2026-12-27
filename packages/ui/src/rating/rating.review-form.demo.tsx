"use client";

import { useState } from "react";
import { Button } from "../button";
import { Field } from "../field";
import { Textarea } from "../textarea";
import { Rating } from ".";

export function RatingReviewFormDemo() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <form
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent(`Thanks: ${data.get("score")} out of 5 for the course`);
      }}
    >
      {/* The name posts the score, and required stops the submit until a star is picked. */}
      <Field label="How was the course?" required>
        <Rating name="score" required allowHalf clearable size="lg" />
      </Field>
      <Field label="What could be better?">
        <Textarea name="comment" placeholder="Optional" />
      </Field>
      <Button type="submit" className="self-start">
        Send review
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {sent}
      </p>
    </form>
  );
}
