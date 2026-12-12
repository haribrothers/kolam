---
"kolamui": minor
---

`kolam init` asks which look components should have, right after the theme: flat (selected), glass, brutal, material or enterprise, each with a one-line description. A look other than flat writes `"look"` to `kolam.json` and the look block to your CSS file; flat writes neither, and `--look flat` now leaves `"look"` out too. `--look <name>` skips the question and `--yes` takes flat.
