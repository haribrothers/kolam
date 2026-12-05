import { ThemeProviderDemo } from "./theme-provider.demo";

/** The switcher in its resting state; the selected option follows the stored mode. */
export function ThemeProviderStates() {
  return (
    <div className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">system selected</p>
      <ThemeProviderDemo />
    </div>
  );
}
