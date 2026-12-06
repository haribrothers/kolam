import { tokens } from "@kolamui/tokens";
import { type ThemeSetting, themeSettings } from "@/lib/theme-settings";
import { CodeBlock } from "./code-block";

function Options({ setting }: { setting: ThemeSetting }) {
  if (setting.key === "fonts") {
    return (
      <p className="text-muted-foreground text-sm">
        {setting.options.map((option) => option.label).join(" · ")}
      </p>
    );
  }
  return (
    <ul aria-label={`${setting.title} options`} className="flex flex-wrap gap-x-4 gap-y-2">
      {setting.options.map((option) => (
        <li
          key={option.label}
          data-option={option.label}
          className="flex items-center gap-2 text-muted-foreground text-sm"
        >
          {option.radius !== undefined ? (
            <span
              aria-hidden="true"
              className="size-5 border-2 border-foreground border-e-0 border-b-0"
              style={{ borderStartStartRadius: option.radius }}
            />
          ) : (
            <span aria-hidden="true" className="flex">
              {option.swatches?.map((colour, index) => (
                <span
                  key={index}
                  className="-ms-1 first:ms-0 size-4 rounded-full border border-border"
                  style={{ background: colour }}
                />
              ))}
            </span>
          )}
          {option.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * The five things a theme is made from, each with the kolam theme's value, what it takes and the
 * command that changes it. Every colour on this page is built from them.
 */
export function ThemeSettings() {
  const settings = themeSettings(tokens);
  return (
    <ol
      aria-label="Theme settings"
      className="not-prose my-6 grid list-none gap-3 ps-0 md:grid-cols-2"
    >
      {settings.map((setting, index) => (
        <li
          key={setting.key}
          data-setting={setting.key}
          className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 md:last:col-span-2"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold text-base text-foreground">
              <span className="me-2 font-mono text-muted-foreground text-xs">{index + 1}</span>
              {setting.title}
            </h3>
            <span className="font-mono text-muted-foreground text-xs">
              kolam: {setting.current}
            </span>
          </div>
          <p className="text-muted-foreground text-sm">{setting.text}</p>
          <Options setting={setting} />
          <CodeBlock
            code={`$ npx kolamui ${setting.command.replace(/^kolam /, "")}`}
            variant="terminal"
          />
        </li>
      ))}
    </ol>
  );
}
