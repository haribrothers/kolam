# Core components (private)

Source for Kolam's core components. They ship only as registry items that `kolam add` copies into projects; this package is never published.

Each component is a folder:

- `base-ui.tsx`: the Base UI implementation (the default).
- `radix.tsx`: the Radix implementation; left out for components that exist only on Base UI.
- `styles.ts`: the variants and props both implementations share.
- `<name>.demo.tsx`: examples used by previews, the docs site and the accessibility checks.
- `<name>.test.tsx`: one suite that runs against every implementation.
- `item.json`: the registry entry (name, version, status, packages).
- `index.ts`: both implementations, and the one the `PrimitivesProvider` picks.

The registry build turns a folder into one item: the Base UI file, with `radix` as a variant.
