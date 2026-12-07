# @kolamui/schema

## 0.1.0

### Minor Changes

- [#6](https://github.com/haribrothers/kolam/pull/6) [`ee50c7d`](https://github.com/haribrothers/kolam/commit/ee50c7db0b65a50e5e8df35b651a7276eba1ef44) Thanks [@haribrothers](https://github.com/haribrothers)! - Add `kolam remove` (backs up, refuses an item another one uses), `kolam list`, `kolam search`, `kolam doctor` (schema, aliases, theme block, updates and registry access; `--fix` adds a missing version), `kolam telemetry on|off|status` (off by default; five fields per command when on) and `kolam migrate primitives --to radix|base-ui`. `kolam.lock` entries record the items they use and the npm packages they asked for.

- [#1](https://github.com/haribrothers/kolam/pull/1) [`6954ba8`](https://github.com/haribrothers/kolam/commit/6954ba864dafc3ba333985d3f17fc4f0fe6749e6) Thanks [@haribrothers](https://github.com/haribrothers)! - First builds of the Kolam packages: the `kolam` command with `--version`; schemas for `kolam.json`, `kolam.lock`, registry manifests and items; registry fetch, verify, build and install helpers; and the design tokens as CSS variables.

- [#6](https://github.com/haribrothers/kolam/pull/6) [`f9acab3`](https://github.com/haribrothers/kolam/commit/f9acab3a04a641aa9f0552e94c3f4572df58237a) Thanks [@haribrothers](https://github.com/haribrothers)! - Items can list the npm packages only one primitive needs in `primitivePackages`; `selectPackages`, `installedPrimitives` and `fallsBackToBaseUi` pick the project's. Builds can require an explicit status (`strictStatus`), keep stable items at 1.0.0 or higher, refuse a stable item that uses an internal one and warn when it uses a preview. Without `KOLAM_REGISTRY_URL` the registry is `https://kolamui.com/r`, and no token is sent to it. `findRawValues` finds raw colours, px radii and ms durations in component source.

- [#10](https://github.com/haribrothers/kolam/pull/10) [`503c310`](https://github.com/haribrothers/kolam/commit/503c31053673feda47afad5db18a363edcee874d) Thanks [@haribrothers](https://github.com/haribrothers)! - Registries in kolam.json must use https (plain http only for localhost), and index entries can carry `deprecatedBy`.

- [#10](https://github.com/haribrothers/kolam/pull/10) [`fb68ee9`](https://github.com/haribrothers/kolam/commit/fb68ee9d4059731d34e31e1edd2e459658599101) Thanks [@haribrothers](https://github.com/haribrothers)! - `kolam.json` accepts `themeSeed`: the accent, neutral, primary, radius and fonts of a theme set with `kolam theme set`.
