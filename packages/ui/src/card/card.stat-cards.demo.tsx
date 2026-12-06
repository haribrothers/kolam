"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from ".";

const stats = [
  { label: "Visitors", value: "12,480", change: "Up 8% on last week", good: true },
  { label: "Sign-ups", value: "342", change: "Up 3% on last week", good: true },
  { label: "Open tickets", value: "18", change: "Up 5 since Monday", good: false },
];

export function CardStatCardsDemo() {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4 sm:grid-cols-3">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardHeader>
            {/* The label is the card's title; the number is its content, set larger. */}
            <CardTitle className="font-medium text-muted-foreground text-sm">
              {stat.label}
            </CardTitle>
          </CardHeader>
          <CardContent className="gap-1">
            <p className="font-semibold text-3xl tabular-nums">{stat.value}</p>
            <CardDescription className={stat.good ? "text-success-text" : "text-danger-text"}>
              {stat.change}
            </CardDescription>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
