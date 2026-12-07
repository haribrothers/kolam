"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Card, CardContent } from "@internal/ui/components/card";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { useState } from "react";

type Kolam = "default" | "secondary" | "outline" | "ghost" | "destructive";

const variants: { value: string; label: string; kolam?: Kolam }[] = [
  { value: "default", label: "Default", kolam: "default" },
  { value: "secondary", label: "Secondary", kolam: "secondary" },
  { value: "outline", label: "Outline", kolam: "outline" },
  { value: "ghost", label: "Ghost", kolam: "ghost" },
  { value: "destructive", label: "Delete", kolam: "destructive" },
  // The variant the page adds: it reads the theme's accent, so another theme brings its own.
  { value: "brand", label: "Brand" },
];

/** "Preview · pick a variant": the button and the code for the chosen variant. */
export function VariantPicker() {
  const [variant, setVariant] = useState("brand");
  const chosen = variants.find((v) => v.value === variant) ?? variants[0];
  return (
    <section
      aria-label="Preview · pick a variant"
      className="not-prose my-6 overflow-hidden rounded-card border border-border"
    >
      <p className="border-border border-b px-4 py-2.5 font-medium text-foreground text-sm">
        Preview · pick a variant
      </p>
      <div className="flex flex-col items-center gap-6 bg-muted px-4 py-8">
        {/* On a phone the six variants scroll sideways inside the well. */}
        <div className="flex max-w-full overflow-x-auto p-1">
          <ToggleGroup
            type="single"
            variant="outline"
            aria-label="Variant"
            value={variant}
            onValueChange={(value) => {
              const next = Array.isArray(value) ? value[0] : value;
              if (next) setVariant(next);
            }}
          >
            {variants.map((v) => (
              <ToggleGroupItem key={v.value} value={v.value}>
                {v.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div data-testid="variant-preview">
          {chosen?.kolam ? (
            <Button variant={chosen.kolam}>{chosen.label}</Button>
          ) : (
            <Button className="bg-accent-subtle text-accent-text hover:bg-accent-subtle/70">
              {chosen?.label}
            </Button>
          )}
        </div>
      </div>
      <div className="border-border border-t px-4 py-3 text-sm">
        <code className="font-mono text-foreground">{`<Button variant="${chosen?.value}">`}</code>
        <p className="mt-1 text-muted-foreground">
          {chosen?.kolam
            ? "One of Kolam's variants."
            : "Your new variant. It reads the accent from your theme, so a team using another theme gets their own brand colour."}
        </p>
      </div>
    </section>
  );
}

const themes = [
  { value: "kolam", label: "Kolam" },
  { value: "peacock", label: "Peacock" },
  { value: "acme", label: "Acme" },
];

/**
 * "Same component, three themes": the sample card re-rendered in the chosen theme. `css` carries
 * the scoped blocks of the themes Kolam's stylesheet doesn't include.
 */
export function ThemeSamples({ css }: { css: string }) {
  const [theme, setTheme] = useState("kolam");
  return (
    <section
      aria-label="Same component, three themes"
      className="not-prose my-6 overflow-hidden rounded-card border border-border"
    >
      <style>{css}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-2.5">
        <p className="font-medium text-foreground text-sm">Same component, three themes</p>
        <SegmentedControl
          aria-label="Theme"
          size="sm"
          options={themes}
          value={theme}
          onValueChange={setTheme}
        />
      </div>
      <div
        data-testid="theme-sample"
        data-theme={theme === "kolam" ? undefined : theme}
        // Acme is a light-only sample, so it stays light when the page is dark.
        data-mode={theme === "acme" ? "light" : undefined}
        data-sample-theme={theme}
        className="flex justify-center bg-background px-4 py-8 text-foreground"
      >
        <Card className="w-full max-w-xs">
          <CardContent className="flex flex-col gap-3">
            <p className="text-muted-foreground text-sm">Active members</p>
            <p className="flex items-baseline gap-2">
              <span className="font-semibold text-3xl tabular-nums">1,284</span>
              <Badge variant="success">+12%</Badge>
            </p>
            <Button>View members</Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
