"use client";

import { Button } from "../button";
import { ButtonGroup, type ButtonGroupProps } from ".";

/** One ButtonGroup with exactly the props the docs preview sets. */
export function ButtonGroupPlayground(props: Partial<ButtonGroupProps>) {
  return (
    <ButtonGroup attached aria-label="Message actions" {...props}>
      <Button variant="outline">Archive</Button>
      <Button variant="outline">Snooze</Button>
      <Button variant="outline">Delete</Button>
    </ButtonGroup>
  );
}
