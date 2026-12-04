"use client";

import { type Mode, ThemeProvider, useTheme } from ".";

const modes: { value: Mode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function ModeSwitcher() {
  const { mode, setMode } = useTheme();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="ui-strong text-foreground">Appearance</legend>
      <div className="inline-flex gap-1 rounded-control bg-segment p-0.5">
        {modes.map((option) => (
          <label
            key={option.value}
            className="ui cursor-pointer rounded-sm px-3 py-1 text-muted-foreground has-checked:bg-surface has-checked:text-foreground has-checked:shadow-segment has-focus-visible:shadow-focus-ring"
          >
            <input
              type="radio"
              name="mode"
              value={option.value}
              checked={mode === option.value}
              onChange={() => setMode(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ThemeProviderDemo() {
  return (
    <ThemeProvider>
      <ModeSwitcher />
    </ThemeProvider>
  );
}
