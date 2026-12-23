---
"kolamui": minor
"@kolamui/registry": minor
---

`kolam init -t <template>` starts a working app. In an empty folder it asks for the framework (or takes `--framework next|vite`), copies the starter that ships with the CLI, applies the flags you give and puts the template on top. In a project without `kolam.json` it runs init and adds the template as one step. A run that fails leaves the folder as it was.

`kolam add <template>` adds a template to a project. Pages that are already there are kept unless you say so (`--yes --prefer registry` replaces them, with a backup), and a Vite project gets the template's routes in `src/routes.tsx` without touching the rest of the file.

Import aliases are also found when `tsconfig.json` only points to other configs, as in new Vite apps.
