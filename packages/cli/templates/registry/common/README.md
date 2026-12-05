# {{title}}

The {{scope}} registry: items built on Kolam that install with `npx kolamui add {{scope}}/<item>`.

- `kolam-registry.json` lists the items.
- `registry/` holds their source; `previews/` the states `kolam dev` shows; `docs/` their pages.
- `components/ui/` holds the Kolam items the previews use, added with `kolam add`.

## Work on it

```bash
npx kolamui dev     # preview every item in light, dark, every size and state
npx kolamui docs    # fill in each docs page, props read from the types
npx kolamui check   # accessibility, tokens, both primitives and secrets
npx kolamui build   # write public/r, ready to host anywhere
```

Host `public/r` on any static host, then add it to a project's kolam.json:

```json
{ "registries": { "{{scope}}": "https://your-host.example/r/{name}.json" } }
```
