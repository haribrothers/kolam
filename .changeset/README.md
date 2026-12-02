# Changesets

Every user-visible change to a published package needs a changeset: run `pnpm changeset`, pick the packages, the bump and write one line in product terms. CI fails a pull request that changes a published package without one.

`kolamui`, `@kolamui/registry` and `@kolamui/schema` always release together with one version (the release train). The other packages version on their own.
