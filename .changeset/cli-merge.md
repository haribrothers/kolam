---
"kolamui": minor
"@kolamui/registry": minor
---

`kolam add` and the new `kolam update` merge registry changes with your edits: unedited files fast-forward, changes on one side merge on their own, and conflicts open a full-screen merge view (or plain prompts with `--no-tui`); `--prefer yours|registry` settles them in CI, and without a choice the run exits 2 writing nothing that conflicts. Every run backs up the files it changes in `.kolam/backup`, and `kolam restore` puts them back. `kolam diff` shows what changed upstream. `@kolamui/registry` adds `threeWayMerge`.
