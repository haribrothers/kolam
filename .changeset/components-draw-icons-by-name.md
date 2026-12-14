---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/icons": minor
---

Every component draws its icons through the project's `components/ui/icon.tsx`: chevrons, ticks, close and clear buttons, alert and toast marks, calendar, clock, search, copy, file, upload and the rest. Adding a component now brings the `icon` item and `@kolamui/icons` with it, and `kolam icons use phosphor` (or any other pack) changes the icons of every installed component with no edits to them. Spinners, the progress ring, kolam drawings, the popover pointer, the menu's radio dot and the empty state's art stay drawn in the component.

On Lucide the icons are Lucide's own drawings, so a few look slightly different from before, such as the calendar, copy, file, user and search marks, the alert's sparkles and the menu bars. Direction icons such as the pagination, calendar, breadcrumb and submenu chevrons now turn round in right-to-left text through the icon itself.

`@kolamui/icons` adds twelve names the components use: `circle-check`, `circle-x`, `chevrons-up-down`, `grip-vertical`, `panel-left`, `pipette`, `repeat`, `rotate-ccw`, `stop`, `thumbs-up`, `wrench` and `circle-dashed`, drawn in every pack. Heroicons lacks `grip-vertical`, `panel-left` and `circle-dashed`, and Remix Icon lacks `circle-dashed`; Lucide draws those.
