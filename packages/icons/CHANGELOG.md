# @kolamui/icons

## 0.1.1

### Patch Changes

- [#37](https://github.com/haribrothers/kolam/pull/37) [`3d40117`](https://github.com/haribrothers/kolam/commit/3d40117b2617857d0659878ad13cd5daa14b95d5) Thanks [@haribrothers](https://github.com/haribrothers)! - The READMEs say that Kolam is in public preview, how to start and where the docs are.

## 0.1.0

### Minor Changes

- [#15](https://github.com/haribrothers/kolam/pull/15) [`15c14c4`](https://github.com/haribrothers/kolam/commit/15c14c4f59be30119e55b46b1a9328b83f267b24) Thanks [@haribrothers](https://github.com/haribrothers)! - Every component draws its icons through the project's `components/ui/icon.tsx`: chevrons, ticks, close and clear buttons, alert and toast marks, calendar, clock, search, copy, file, upload and the rest. Adding a component now brings the `icon` item and `@kolamui/icons` with it, and `kolam icons use phosphor` (or any other pack) changes the icons of every installed component with no edits to them. Spinners, the progress ring, kolam drawings, the popover pointer, the menu's radio dot and the empty state's art stay drawn in the component.

  On Lucide the icons are Lucide's own drawings, so a few look slightly different from before, such as the calendar, copy, file, user and search marks, the alert's sparkles and the menu bars. Direction icons such as the pagination, calendar, breadcrumb and submenu chevrons now turn round in right-to-left text through the icon itself.

  `@kolamui/icons` adds twelve names the components use: `circle-check`, `circle-x`, `chevrons-up-down`, `grip-vertical`, `panel-left`, `pipette`, `repeat`, `rotate-ccw`, `stop`, `thumbs-up`, `wrench` and `circle-dashed`, drawn in every pack. Heroicons lacks `grip-vertical`, `panel-left` and `circle-dashed`, and Remix Icon lacks `circle-dashed`; Lucide draws those.

- [#15](https://github.com/haribrothers/kolam/pull/15) [`95b1a73`](https://github.com/haribrothers/kolam/commit/95b1a73f004fe00456ff2af84bf6a18f06fc2777) Thanks [@haribrothers](https://github.com/haribrothers)! - First release of `@kolamui/icons`: one set of icon names for every pack. `<Icon name="calendar" />` draws the name in the project's pack (Lucide by default, or Phosphor, Tabler, Heroicons, Remix Icon or Hugeicons), and a name the pack lacks is drawn by Lucide with one warning per name in development. `iconMap` points a name at another drawing, named exports such as `Calendar` tree-shake to one icon each, and `@kolamui/icons/names.json` lists every name. `@kolamui/icons/avatar` makes seeded kolam, geometric or initials avatars as SVG with `generateAvatar(seed, { style, shape })`.
