import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplatePreview } from "@/components/templates/template-preview";
import { readRegistryItems } from "@/lib/generated-data";
import { hasTemplateRoute, templateItems } from "@/lib/templates";

interface Props {
  params: Promise<{ id: string; path?: string[] }>;
}

// Each page of the template names itself, as it does in the installed app, so the site's own title
// steps aside. A demo isn't a page to find in a search either.
export const metadata: Metadata = { title: null, robots: { index: false } };

export const dynamicParams = false;

/** The routes without parameters; the host serves the template's first page for the rest. */
export async function generateStaticParams() {
  return templateItems(await readRegistryItems()).flatMap((item) =>
    (Array.isArray(item.meta?.routes) ? item.meta.routes.map(String) : ["/"])
      .filter((route) => !route.includes(":"))
      .map((route) => ({ id: item.name, path: route.split("/").filter(Boolean) })),
  );
}

/** A template running as a whole app: every address under it is one of the template's own routes. */
export default async function TemplatePreviewPage({ params }: Props) {
  const { id, path = [] } = await params;
  const item = templateItems(await readRegistryItems()).find((entry) => entry.name === id);
  if (!item || !hasTemplateRoute(item, path)) notFound();
  return <TemplatePreview id={id} />;
}
