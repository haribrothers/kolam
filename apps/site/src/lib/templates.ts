import type { RegistryItem } from "./registry-items.ts";

/** The registry's templates, whole apps started with `kolam init -t`. */
export function templateItems(items: readonly RegistryItem[]): RegistryItem[] {
  return items.filter((item) => item.kind === "template" && item.status !== "deprecated");
}

/** Where a template runs on the site; its own routes follow. */
export const templatePreviewUrl = (id: string) => `/templates/${id}/preview`;

/** Whether one of a template's routes, such as `/products/:slug`, has this path. */
export function hasTemplateRoute(item: Pick<RegistryItem, "meta">, path: readonly string[]) {
  const routes = Array.isArray(item.meta?.routes) ? item.meta.routes.map(String) : [];
  return routes.some((route) => {
    const parts = route.split("/").filter(Boolean);
    return (
      parts.length === path.length &&
      parts.every((part, index) => part.startsWith(":") || part === path[index])
    );
  });
}
