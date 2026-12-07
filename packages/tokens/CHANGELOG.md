# @kolamui/tokens

## 0.1.0

### Minor Changes

- [#6](https://github.com/haribrothers/kolam/pull/6) [`5a5fde7`](https://github.com/haribrothers/kolam/commit/5a5fde7833a6e260f10db3e4d52623a459fecd4d) Thanks [@haribrothers](https://github.com/haribrothers)! - New package `@kolamui/color`: OKLCH conversion, sRGB gamut mapping that keeps lightness and hue, accent and neutral ramps, and WCAG contrast. `@kolamui/tokens` generates the six free built-in themes (kolam, neutral, turmeric, peacock, indigo, high-contrast) from their seeds with a contrast gate, ships them as `themes/<id>.json`, and writes theme blocks and `[data-theme]`-scoped blocks for any of them.

- [#1](https://github.com/haribrothers/kolam/pull/1) [`6954ba8`](https://github.com/haribrothers/kolam/commit/6954ba864dafc3ba333985d3f17fc4f0fe6749e6) Thanks [@haribrothers](https://github.com/haribrothers)! - First builds of the Kolam packages: the `kolam` command with `--version`; schemas for `kolam.json`, `kolam.lock`, registry manifests and items; registry fetch, verify, build and install helpers; and the design tokens as CSS variables.

- [#6](https://github.com/haribrothers/kolam/pull/6) [`b41a303`](https://github.com/haribrothers/kolam/commit/b41a30364bc62036ff9e8a030a72d73febf1d094) Thanks [@haribrothers](https://github.com/haribrothers)! - Add the `scrollbar-thumb`, `scrollbar-thumb-hover` and `scrollbar-track` colour tokens, and thin themed scrollbars on every scrolling box (a 6 px rounded thumb that grows to 10 px under the pointer) in `kolam.css` and the theme block `kolam init` writes, so the browser's default scrollbar never shows.

- [#6](https://github.com/haribrothers/kolam/pull/6) [`6e49565`](https://github.com/haribrothers/kolam/commit/6e4956535bb476b5d315c60ffe0bb1d0065d3fa8) Thanks [@haribrothers](https://github.com/haribrothers)! - Themes now load their fonts, self-hosted. The theme block starts with an `@import` for each of the theme's font packages (`@fontsource-variable/geist` and `@fontsource-variable/geist-mono` for the built-in themes), and the font stacks name the variable family first: `"Geist Variable", "Geist", system-ui, sans-serif`. `@kolamui/tokens` exports the font table (`fontPackages`, `fontPackage`, `themeFonts`, `fontImports`) mapping each family a theme can use to the npm package that self-hosts it. `kolam init` installs the theme's font packages with its runtime packages; `kolam theme add` installs the new theme's missing font packages and names the ones the theme no longer uses, leaving them installed. A font Kolam has no package for, or one a `--scoped` theme needs, gets a one-line note saying what to install and import.

- [#6](https://github.com/haribrothers/kolam/pull/6) [`f9acab3`](https://github.com/haribrothers/kolam/commit/f9acab3a04a641aa9f0552e94c3f4572df58237a) Thanks [@haribrothers](https://github.com/haribrothers)! - Generate `kolam.css`, the Tailwind CSS 4 `@theme` mapping (`theme.css`), a W3C design-tokens file and a Figma Variables payload from one token source. The build stops when a colour's value differs from the primitive it refers to or a token has no usage note, and `checkContrast` and `checkStatedRatios` check every token's contrast. `generateProjectCss` and `generateThemeBlock` write a project's density, radius and layout style. `tokens.css` is now `kolam.css`.

- [#10](https://github.com/haribrothers/kolam/pull/10) [`fb68ee9`](https://github.com/haribrothers/kolam/commit/fb68ee9d4059731d34e31e1edd2e459658599101) Thanks [@haribrothers](https://github.com/haribrothers)! - Add `generateThemeFromSeed`, which builds a theme from an accent, a neutral family, a primary style, a radius and fonts by the same rule as the built-in themes, and `neutralFamilyNames`.

### Patch Changes

- [#9](https://github.com/haribrothers/kolam/pull/9) [`9ffb2a6`](https://github.com/haribrothers/kolam/commit/9ffb2a623f112897e782150a62532e66a52d8f7a) Thanks [@haribrothers](https://github.com/haribrothers)! - Generated CSS (`kolam.css` and the theme block `kolam init` writes) is printed the way CSS formatters print it: lower-case hex, one declaration and one selector a line, spaced colour functions, leading zeros and quoted attribute values. A project's formatter now leaves it unchanged.
- Updated dependencies [[`5a5fde7`](https://github.com/haribrothers/kolam/commit/5a5fde7833a6e260f10db3e4d52623a459fecd4d)]:
  - @kolamui/color@0.1.0
