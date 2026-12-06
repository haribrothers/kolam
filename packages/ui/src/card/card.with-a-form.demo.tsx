"use client";

import { useState } from "react";
import { Button } from "../button";
import { Field } from "../field";
import { Input } from "../input";
import { Label } from "../label";
import { Textarea } from "../textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from ".";

export function CardWithAFormDemo() {
  const [sent, setSent] = useState(false);
  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>Contact support</CardTitle>
        <CardDescription>We reply within one working day.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="card-form-support"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(true);
          }}
        >
          <Field label="Subject" required>
            <Input name="subject" required defaultValue="Can't add a second admin" />
          </Field>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="card-form-message" required>
              What happened?
            </Label>
            <Textarea id="card-form-message" name="message" required minRows={3} />
          </div>
        </form>
      </CardContent>
      {/* The footer sits outside the form, so `form` ties its button to it. */}
      <CardFooter>
        <Button type="submit" form="card-form-support">
          Send message
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {sent ? "Message sent" : null}
        </p>
      </CardFooter>
    </Card>
  );
}
