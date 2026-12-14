// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `value`, `from` and `locale` have
// no default of their own, so the defaults here are the playground's sample.
import { z } from "zod";

const locales = ["en-US", "en-IN", "de-DE", "fr-FR", "ja-JP", "ar-EG"] as const;

export const controls = z.object({
  value: z.number().int().min(0).max(10000).default(1284).meta({ label: "Value" }),
  from: z.number().int().min(0).max(10000).default(0).meta({ label: "Start from" }),
  format: z.enum(["standard", "compact"]).default("standard").meta({ label: "Format" }),
  locale: z
    .enum(locales)
    .default("en-US")
    .meta({
      label: "Locale",
      optionLabels: Object.fromEntries(locales.map((locale) => [locale, locale])),
    }),
});
