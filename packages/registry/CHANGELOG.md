# @kolamui/registry

## 0.1.0

### Minor Changes

- [#6](https://github.com/haribrothers/kolam/pull/6) [`37b05d3`](https://github.com/haribrothers/kolam/commit/37b05d34ea631e40f4622ccc40b02e8db545abcb) Thanks [@haribrothers](https://github.com/haribrothers)! - `kolam add` and the new `kolam update` merge registry changes with your edits: unedited files fast-forward, changes on one side merge on their own, and conflicts open a full-screen merge view (or plain prompts with `--no-tui`); `--prefer yours|registry` settles them in CI, and without a choice the run exits 2 writing nothing that conflicts. Every run backs up the files it changes in `.kolam/backup`, and `kolam restore` puts them back. `kolam diff` shows what changed upstream. `@kolamui/registry` adds `threeWayMerge`.

- [#1](https://github.com/haribrothers/kolam/pull/1) [`6954ba8`](https://github.com/haribrothers/kolam/commit/6954ba864dafc3ba333985d3f17fc4f0fe6749e6) Thanks [@haribrothers](https://github.com/haribrothers)! - First builds of the Kolam packages: the `kolam` command with `--version`; schemas for `kolam.json`, `kolam.lock`, registry manifests and items; registry fetch, verify, build and install helpers; and the design tokens as CSS variables.

- [#6](https://github.com/haribrothers/kolam/pull/6) [`f9acab3`](https://github.com/haribrothers/kolam/commit/f9acab3a04a641aa9f0552e94c3f4572df58237a) Thanks [@haribrothers](https://github.com/haribrothers)! - Items can list the npm packages only one primitive needs in `primitivePackages`; `selectPackages`, `installedPrimitives` and `fallsBackToBaseUi` pick the project's. Builds can require an explicit status (`strictStatus`), keep stable items at 1.0.0 or higher, refuse a stable item that uses an internal one and warn when it uses a preview. Without `KOLAM_REGISTRY_URL` the registry is `https://kolamui.com/r`, and no token is sent to it. `findRawValues` finds raw colours, px radii and ms durations in component source.

### Patch Changes

- Updated dependencies [[`ee50c7d`](https://github.com/haribrothers/kolam/commit/ee50c7db0b65a50e5e8df35b651a7276eba1ef44), [`6954ba8`](https://github.com/haribrothers/kolam/commit/6954ba864dafc3ba333985d3f17fc4f0fe6749e6), [`f9acab3`](https://github.com/haribrothers/kolam/commit/f9acab3a04a641aa9f0552e94c3f4572df58237a)]:
  - @kolamui/schema@0.1.0
