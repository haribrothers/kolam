---
"@kolamui/registry": minor
---

`checkRegistry` runs the build checks on any source of files and returns problems grouped by check (schema, names, files, secrets, aliases, status) along with raw values, without throwing. `GithubRegistry` reads registries straight from public GitHub repositories at a branch, tag or commit. `planRegistryOutput` and `writeRegistryOutput` write a build next to earlier ones and refuse to change a built version. `scopedRegistry` turns a kolam.json `registries` entry into a registry config, with `{version}` templates and an index. `useCandidates` says where an item named in `uses` comes from. Builds embed item docs, list `deprecatedBy` in the index, and catch `kol_` tokens; `findRawValues` can also report fixed px sizes.
