---
"@kolamui/tokens": minor
"kolamui": minor
---

Themes now load their fonts, self-hosted. The theme block starts with an `@import` for each of the theme's font packages (`@fontsource-variable/geist` and `@fontsource-variable/geist-mono` for the built-in themes), and the font stacks name the variable family first: `"Geist Variable", "Geist", system-ui, sans-serif`. `@kolamui/tokens` exports the font table (`fontPackages`, `fontPackage`, `themeFonts`, `fontImports`) mapping each family a theme can use to the npm package that self-hosts it. `kolam init` installs the theme's font packages with its runtime packages; `kolam theme add` installs the new theme's missing font packages and names the ones the theme no longer uses, leaving them installed. A font Kolam has no package for, or one a `--scoped` theme needs, gets a one-line note saying what to install and import.
