"use client";

import { Autocomplete } from "@internal/ui/components/autocomplete";
import { Button } from "@internal/ui/components/button";
import { Combobox } from "@internal/ui/components/combobox";
import { DatePicker } from "@internal/ui/components/date-picker";
import { DateRangePicker } from "@internal/ui/components/date-range-picker";
import { Input } from "@internal/ui/components/input";
import { InputGroup } from "@internal/ui/components/input-group";
import { NativeSelect } from "@internal/ui/components/native-select";
import { NumberField } from "@internal/ui/components/number-field";
import { PhoneInput } from "@internal/ui/components/phone-input";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { TagsInput } from "@internal/ui/components/tags-input";
import { TimePicker } from "@internal/ui/components/time-picker";
import { TimeZoneSelect } from "@internal/ui/components/time-zone-select";
import { Toggle } from "@internal/ui/components/toggle";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import type { ReactNode } from "react";

type Size = "sm" | "md" | "lg";
const all: Size[] = ["sm", "md", "lg"];
const noSuggestions = () => [];

/** Every control that takes a size, rendered once at each size it supports. */
const samples: Record<string, { sizes: Size[]; render: (size: Size, label: string) => ReactNode }> =
  {
    button: { sizes: all, render: (size) => <Button size={size}>Save</Button> },
    toggle: {
      sizes: all,
      render: (size, label) => (
        <Toggle size={size} aria-label={label}>
          B
        </Toggle>
      ),
    },
    "toggle-group": {
      sizes: all,
      render: (size, label) => (
        <ToggleGroup type="single" size={size} defaultValue="day" aria-label={label}>
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
        </ToggleGroup>
      ),
    },
    input: { sizes: all, render: (size, label) => <Input size={size} aria-label={label} /> },
    "input-group": {
      sizes: all,
      render: (size, label) => <InputGroup size={size} aria-label={label} start="@" />,
    },
    "number-field": {
      sizes: all,
      render: (size, label) => <NumberField size={size} aria-label={label} defaultValue={4} />,
    },
    autocomplete: {
      sizes: all,
      render: (size, label) => (
        <Autocomplete size={size} aria-label={label} getSuggestions={noSuggestions} />
      ),
    },
    combobox: {
      sizes: all,
      render: (size, label) => (
        <Combobox size={size} aria-label={label} items={[{ value: "in", label: "India" }]} />
      ),
    },
    "date-picker": {
      sizes: all,
      render: (size, label) => <DatePicker size={size} aria-label={label} locale="en-GB" />,
    },
    "date-range-picker": {
      sizes: all,
      render: (size, label) => <DateRangePicker size={size} aria-label={label} locale="en-GB" />,
    },
    "native-select": {
      sizes: all,
      render: (size, label) => (
        <NativeSelect size={size} aria-label={label} defaultValue="in">
          <option value="in">India</option>
          <option value="sg">Singapore</option>
        </NativeSelect>
      ),
    },
    "phone-input": {
      sizes: all,
      render: (size, label) => <PhoneInput size={size} aria-label={label} defaultCountry="IN" />,
    },
    select: {
      sizes: all,
      render: (size, label) => (
        <Select size={size} aria-label={label} defaultValue="pro">
          <SelectItem value="free">Free</SelectItem>
          <SelectItem value="pro">Pro</SelectItem>
        </Select>
      ),
    },
    "time-zone-select": {
      sizes: all,
      render: (size, label) => (
        <TimeZoneSelect size={size} aria-label={label} defaultValue="Asia/Kolkata" />
      ),
    },
    "time-picker": {
      sizes: all,
      render: (size, label) => <TimePicker size={size} aria-label={label} hourCycle={24} />,
    },
    "tags-input": {
      sizes: ["sm", "md"],
      render: (size, label) => (
        <TagsInput size={size === "lg" ? "md" : size} aria-label={label} defaultValue={["ui"]} />
      ),
    },
    tabs: {
      sizes: ["sm", "md"],
      render: (size, label) => (
        <Tabs defaultValue="one" size={size === "lg" ? "md" : size}>
          <TabsList aria-label={label}>
            <TabsTab value="one">Overview</TabsTab>
            <TabsTab value="two">Activity</TabsTab>
          </TabsList>
          <TabsPanel value="one">
            <span className="sr-only">Overview</span>
          </TabsPanel>
          <TabsPanel value="two">
            <span className="sr-only">Activity</span>
          </TabsPanel>
        </Tabs>
      ),
    },
  };

/** Internal fixture for the size checks: each sized control at sm, md and lg. */
export function SizeSamples() {
  return (
    <main
      data-mode="light"
      data-density="default"
      className="flex min-h-screen flex-col gap-6 bg-background p-6 text-foreground"
    >
      <h1 className="h3">Control sizes</h1>
      {Object.entries(samples).map(([item, { sizes, render }]) => (
        <section key={item} aria-label={item} className="flex flex-col gap-2">
          <h2 className="font-medium text-sm">{item}</h2>
          <div className="flex flex-wrap items-start gap-4">
            {sizes.map((size) => (
              <div
                key={size}
                data-size-sample={item}
                data-size={size}
                className="flex w-64 flex-col items-start"
              >
                {render(size, `${item} ${size}`)}
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
