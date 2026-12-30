# @kolamui/registry

Resolve, fetch, verify, build and install Kolam registry items. Used by the `kolam` CLI and by tools that work with Kolam registries.

> Kolam is in public preview. Until 1.0, a minor release may change how something works; see the [changelog](https://kolamui.com/changelog).

```ts
import { fetchItem, resolveRegistry, writeItemFiles } from "@kolamui/registry";

const registry = resolveRegistry(); // KOLAM_REGISTRY_URL and KOLAM_REGISTRY_TOKEN
const item = await fetchItem(registry, "button"); // checks the schema and every file's sha256
```

Errors are `KolamError`s with a `code` (`E_REGISTRY`, `E_INTEGRITY`, `E_UNSAFE_ITEM`, …) and the CLI `exitCode` for it.

## Licence

MIT
