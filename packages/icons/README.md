# @kolamui/icons

One set of icon names for every pack. Kolam components ask for icons by name, and the project's pack draws them: Lucide by default, or Phosphor, Tabler, Heroicons, Remix Icon, Hugeicons or your own SVGs. Colours always come from `currentColor`.

> Kolam is in public preview. Until 1.0, a minor release may change how something works; see the [changelog](https://kolamui.com/changelog).

## Install

```sh
npx kolamui add icon
```

This writes `components/ui/icon.tsx`, bound to the pack in `kolam.json`, and installs `@kolamui/icons`.

## Use an icon

```tsx
import { Icon } from "@/components/ui/icon";

<Icon name="calendar" />
<Icon name="trash" size="sm" label="Delete" />
```

- `size` is `sm` (14 px), `md` (16 px, the default), `lg` (20 px) or a number of px.
- Without `label` the icon is decoration and hidden from assistive tech; with it, it is an image with that name.
- `strokeWidth` sets the line width of stroke drawings (2 by default).
- Icons that point a way, such as `arrow-right` and `chevron-left`, flip in right-to-left pages.

Named exports tree-shake to one icon each:

```tsx
import { Calendar, MapPin } from "@kolamui/icons";
```

Every name is in `@kolamui/icons/names.json`.

## Switch packs

```sh
npx kolamui icons use phosphor
```

This sets `"iconLibrary": "phosphor"` in `kolam.json`, installs `@phosphor-icons/react` and points `components/ui/icon.tsx` at it. `iconStyle` picks Phosphor's weight or the solid style of Heroicons and Remix Icon. A name the pack lacks is drawn by Lucide, with one warning per name in development; `"iconMap": { "sparkles": "star" }` draws another of the pack's icons instead. `npx kolamui icons check` lists the names your source uses that the pack lacks.

Your own SVGs become a pack with `npx kolamui icons add-pack ./brand-icons --name brand`.

## Avatars

```ts
import { generateAvatar } from "@kolamui/icons/avatar";

generateAvatar("Asha Kumar", { style: "kolam", shape: "circle" }); // an SVG string
```

The same seed always draws the same art: white lines on one of the theme's `chart-1…5` colours. Pass `colors` to resolve them for a file.

## Licence

MIT. The pack drawings keep their own licences: Lucide (ISC), Phosphor (MIT), Tabler (MIT), Heroicons (MIT), Remix Icon (Remix Icon License 1.0) and Hugeicons free icons (MIT).
