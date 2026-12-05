import { componentNames } from "@internal/ui/names";
import { notFound } from "next/navigation";
import { PreviewFrame } from "./preview-frame";

const modes = ["light", "dark"] as const;
const primitives = ["base-ui", "radix"] as const;
const views = ["demo", "states"] as const;

type Search = Record<string, string | string[] | undefined>;

function pick<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function generateStaticParams() {
  return componentNames.map((item) => ({ item }));
}

/**
 * Renders one component's demos for previews and accessibility checks:
 * `?mode=light|dark`, `?theme=high-contrast` (light only) and `?primitives=base-ui|radix`.
 * `?view=states` renders the component's states demo instead, for the cross-component checks.
 */
export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ item: string }>;
  searchParams: Promise<Search>;
}) {
  const { item } = await params;
  const search = await searchParams;
  if (!(componentNames as readonly string[]).includes(item)) notFound();
  const theme = search.theme === "high-contrast" ? "high-contrast" : undefined;
  return (
    <PreviewFrame
      item={item}
      mode={theme ? "light" : pick(search.mode, modes, "light")}
      theme={theme}
      primitives={pick(search.primitives, primitives, "base-ui")}
      view={pick(search.view, views, "demo")}
    />
  );
}
