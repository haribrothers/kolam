import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import { proseLink } from "@/components/site/styles";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { looksPageUrl, showsLooksPage } from "@/lib/looks-page";
import { type ThemeSetting, themeSettings } from "@/lib/theme-settings";
import { CodeBlock } from "./code-block";

/**
 * A small sample of each look, drawn with the site's own tokens: Flat's 1 px outline, Glass's
 * clear tint and pill, Brutal's thick border and hard shadow, Material-style's tinted pill and
 * Enterprise-sharp's filled field with a bottom rule.
 */
const lookChip: Record<string, string> = {
  flat: "rounded-sm border border-input bg-surface",
  glass:
    "rounded-full border border-foreground/12 bg-linear-135 from-accent/18 to-chart-2/18 inset-shadow-[0_1px_0] inset-shadow-surface",
  brutal:
    "rounded-xs border-2 border-foreground bg-surface font-bold shadow-[2px_2px_0_var(--foreground)]",
  material: "rounded-full bg-accent/10",
  enterprise: "border-muted-foreground border-b bg-muted font-normal",
};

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
          {option.look !== undefined ? (
            <span
              aria-hidden="true"
              data-look-sample={option.look}
              className={`inline-flex h-5.5 items-center px-2 text-[0.6875rem] text-foreground ${lookChip[option.look] ?? lookChip.flat}`}
            >
              Aa
            </span>
          ) : option.radius !== undefined ? (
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
 * The six things a theme is made from, each with the kolam theme's value, what it takes and the
 * command that changes it. Every colour on this page is built from them.
 */
export function ThemeSettings() {
  const settings = themeSettings(tokens);
  const looks = showsLooksPage(siteEnvironment, phaseContext);
  return (
    <ol
      aria-label="Theme settings"
      className="not-prose my-6 grid list-none grid-cols-1 gap-3 ps-0 @xl:grid-cols-2"
    >
      {settings.map((setting, index) => (
        <li
          key={setting.key}
          data-setting={setting.key}
          className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4"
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
          {looks && setting.key === "look" ? (
            <Link href={looksPageUrl} className={`self-start text-sm ${proseLink}`}>
              Compare the looks
            </Link>
          ) : null}
          <CodeBlock
            code={`$ npx kolamui ${setting.command.replace(/^kolam /, "")}`}
            variant="terminal"
          />
        </li>
      ))}
    </ol>
  );
}
