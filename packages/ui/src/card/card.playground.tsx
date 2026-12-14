"use client";

import { Card, CardDescription, CardHeader, type CardProps, CardTitle } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { padding: "lg" };

/** One Card with exactly the props the docs preview sets. */
export function CardPlayground(props: Partial<CardProps>) {
  return (
    <div className="w-full max-w-sm">
      <Card padding="lg" {...props}>
        <CardHeader>
          <CardTitle>Enterprise</CardTitle>
          <CardDescription>Talk to us about seats and support.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
