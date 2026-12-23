import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { createMemoryRouter, type RouteObject, RouterProvider } from "react-router";
import { PrimitivesProvider } from "../src/primitives";

type Primitives = Parameters<typeof PrimitivesProvider>[0]["value"];

/** Opens a template at one of its addresses, with its own route objects. */
export function openTemplate(routes: RouteObject[], address: string, primitives: Primitives) {
  const router = createMemoryRouter(routes, { initialEntries: [address] });
  const view = render(
    <PrimitivesProvider value={primitives}>
      <RouterProvider router={router} />
    </PrimitivesProvider>,
  );
  return { ...view, router };
}

interface ItemJson {
  uses?: string[];
  tier?: string;
  meta?: { tier?: string };
}

const readItem = (folder: string) =>
  JSON.parse(readFileSync(path.join(folder, "item.json"), "utf8")) as ItemJson;

/** Every item a template brings with it, through the items it uses, with where each one lives. */
export function itemsOf(template: string): Map<string, ItemJson> {
  const found = new Map<string, ItemJson>();
  const queue = [...(readItem(`templates/${template}`).uses ?? [])];
  const folders = ["src", "blocks", "lib"].map((root) => ({
    root,
    names: new Set(readdirSync(root)),
  }));
  for (const name of queue) {
    if (found.has(name)) continue;
    const root = folders.find(({ names }) => names.has(name))?.root;
    // Everything in this repository is free, so an item from elsewhere is one with a licence.
    if (!root) throw new Error(`${template} uses ${name}, which is not in this repository.`);
    const item = readItem(`${root}/${name}`);
    found.set(name, item);
    queue.push(...(item.uses ?? []));
  }
  return found;
}
