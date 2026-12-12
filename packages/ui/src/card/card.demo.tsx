"use client";

import { useState } from "react";
import { Button } from "../button";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  type CardProps,
  CardTitle,
} from ".";

function Popular() {
  return (
    <span className="rounded-badge bg-accent-subtle px-2 py-0.5 font-medium text-accent-text text-xs">
      Popular
    </span>
  );
}

const plans = [
  { id: "solo", name: "Solo plan", detail: "One person, one-time payment." },
  { id: "team", name: "Team plan", detail: "Up to 10 people, one-time payment." },
];

export function CardDemo(preview: Partial<CardProps>) {
  const [chosen, setChosen] = useState("team");
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((plan) => (
          <Card key={plan.id} selected={chosen === plan.id} data-testid={`plan-${plan.id}`}>
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              {plan.id === "team" ? (
                <CardAction>
                  <Popular />
                </CardAction>
              ) : null}
              <CardDescription>{plan.detail}</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button size="sm" onClick={() => setChosen(plan.id)}>
                {chosen === plan.id ? "Chosen" : "Choose"}
              </Button>
              <Button size="sm" variant="ghost">
                Compare
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card href="#studio" data-testid="plan-studio">
          <CardHeader>
            <CardTitle>Studio plan</CardTitle>
            <CardDescription>Themes, Figma sync and the builder.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button size="sm">Choose</Button>
            <Button size="sm" variant="ghost">
              Compare
            </Button>
          </CardFooter>
        </Card>
        <Card padding="lg" data-testid="plan-large" {...preview}>
          <CardHeader>
            <CardTitle>Enterprise</CardTitle>
            <CardDescription>Talk to us about seats and support.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
