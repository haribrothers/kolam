# Contributing to Kolam

Thank you for helping. Kolam is in public preview: bug reports and small fixes are welcome as they are. For anything larger, open an issue first so we can agree on it before you build it.

## Set up

You need Node 24 LTS and pnpm 10 (Corepack picks the version from `package.json`).

```sh
corepack enable
pnpm install
pnpm dev            # the site on http://localhost:3000
```

## Everyday commands

| Command                             | Does                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm build`                        | builds every package and the site                                                                             |
| `pnpm test`                         | unit and component tests, plus the repository checks in `scripts/test`                                        |
| `pnpm test:e2e`                     | end-to-end tests: the site, the staging registry and the CLI                                                  |
| `pnpm check:a11y`                   | axe over every component demo in light, dark and high contrast, with both primitives                          |
| `pnpm check:tokens`                 | fails on a raw colour, px radius or ms duration in component source, naming file and line                     |
| `pnpm test:visual`                  | screenshots of every component's states in light, dark and high contrast, both primitives                     |
| `pnpm visual:update`                | regenerates the visual baselines in Docker, in the same Linux image CI uses                                   |
| `pnpm --filter @internal/ui states` | serves `/states/<name>`: one component's states in light and dark                                             |
| `pnpm lint` / `pnpm format`         | Biome                                                                                                         |
| `pnpm typecheck`                    | TypeScript in every package                                                                                   |
| `pnpm registry:build`               | builds the registry into `apps/site/public/r`; `--staging` also builds internal items into `public/r-staging` |
| `pnpm changeset`                    | records a release note for a published package                                                                |

End-to-end and accessibility tests need Chromium once: `pnpm --filter @internal/site exec playwright install chromium`. Visual baselines are made only with `pnpm visual:update`, never on a Mac directly, because fonts render differently.

## Layout

- `packages/schema`, `packages/registry`, `packages/tokens`, `packages/cli`: published to npm as `@kolamui/schema`, `@kolamui/registry`, `@kolamui/tokens` and `kolamui` (the `kolam` command).
- `packages/ui`: core component source. Each component is a folder with `base-ui.tsx`, `radix.tsx` (left out for Base UI-only components), a shared `styles.ts`, demos and one test suite that runs on both. Components ship as registry items, never as an npm package.
- `packages/registry-build`: builds Kolam's own registry with the same checks as `kolam build`.
- `packages/config`: feature flags and shared TypeScript settings. `packages/testing`: test helpers and the fixture apps the CLI tests install into.
- `apps/site`: the docs and marketing site, previews and the registry.
- `templates/`: the Next.js and Vite starters, mirrored to their own repositories on each release.

Packages never import from `apps/`, nothing imports `packages/blocks`, and the CLI never imports React.

## Branches and releases

- Nothing is committed to `main`; every change lands by pull request, and CI must pass.
- Add a changeset (`pnpm changeset`) with every user-visible change to a published package; CI fails a pull request without one.
- Every merge to `main` publishes a canary (`npx kolamui@canary`). Stable releases happen when the "Version packages" pull request is merged. Only the release workflow publishes; nobody publishes by hand.
- The site's changelog is written by hand. Before a stable release, add `apps/site/content/changelog/<version>.mdx` with what changed for the people who use Kolam.

## Item versions

Each registry item has a `version` in its `item.json`. `kolam diff` and `kolam update` compare it with the version a project installed, so an item that changes needs a new one, or people are never offered the change. CI fails when an item differs from the copy kept in `packages/registry-build/published`.

- After changing items, run `pnpm registry:build` and `pnpm registry:versions bump`: every changed item that still has a published version gets its next patch version. Write a new minor version yourself for a new feature.
- Before a site release, run `pnpm registry:versions record` and commit the files. The site keeps serving every recorded version, because updates merge people's own edits against the version they installed. The production deploy stops if one is missing.

## Staging registry

Internal items are served only by the password-protected staging registry. Point a project at it with:

```sh
export KOLAM_REGISTRY_URL=https://<staging host>/r-staging
export KOLAM_REGISTRY_TOKEN=<token>
```
