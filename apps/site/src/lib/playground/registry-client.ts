import { type PlaygroundItem, playgroundItem } from "./sandbox.ts";

/**
 * Reads registry items and theme stylesheets for the playground from the site, once each per
 * page. A failed read is not kept, so trying again asks again.
 */
export function createRegistryClient(registry: string, themesPath: string) {
  const items = new Map<string, Promise<PlaygroundItem>>();
  const themes = new Map<string, Promise<string>>();

  const remember = <T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>) => {
    let pending = cache.get(key);
    if (!pending) {
      pending = load().catch((error: unknown) => {
        cache.delete(key);
        throw error;
      });
      cache.set(key, pending);
    }
    return pending;
  };

  return {
    item(name: string): Promise<PlaygroundItem> {
      return remember(items, name, async () => {
        const response = await fetch(`${registry}/${encodeURIComponent(name)}.json`);
        if (!response.ok) throw new Error(`Couldn't load ${name} from the registry.`);
        const parsed = playgroundItem.safeParse(await response.json());
        if (!parsed.success) throw new Error(`${name} from the registry isn't a component.`);
        return parsed.data;
      });
    },
    theme(id: string): Promise<string> {
      return remember(themes, id, async () => {
        const response = await fetch(`${themesPath}/${encodeURIComponent(id)}.css`);
        if (!response.ok) throw new Error(`Couldn't load the ${id} theme.`);
        return response.text();
      });
    },
  };
}

export type RegistryClient = ReturnType<typeof createRegistryClient>;
