# @kolamui/schema

Zod schemas, TypeScript types and JSON Schemas for Kolam's file formats: `kolam.json`, `kolam.lock`, a registry's `kolam-registry.json`, built registry items and the registry index.

> Kolam is in private alpha. Nothing is released yet; only canary builds are published.

```ts
import { kolamJson, registryItem } from "@kolamui/schema";

const config = kolamJson.parse(JSON.parse(text));
```

The JSON Schemas ship in `@kolamui/schema/json/*.json`.

## Licence

MIT
