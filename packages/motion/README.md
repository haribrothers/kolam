# @kolamui/motion

Kolam's motion: presets built on the motion tokens, the `Motion` and `MotionList` wrappers and one reduced-motion rule, so your own UI moves with the same timing as Kolam components.

> Kolam is in private alpha. Nothing is released yet; only canary builds are published.

## Install

```sh
npx kolamui add motion
```

This writes `components/motion.tsx` (`Motion`, `MotionList`, `MotionConfig`, `useReducedMotion`) and installs `@kolamui/motion`. The file imports the presets' CSS.

The motion tokens come with `@kolamui/tokens`, which `kolam init` already wrote into your CSS: `var(--duration-base)` and `var(--ease-enter)` in CSS, or `duration-base ease-enter` in Tailwind.

## Use a preset

```tsx
import { Motion, MotionList } from "@/components/motion";

<Motion preset="fade-up">
  <Card>…</Card>
</Motion>

<MotionList preset="fade-up" stagger="fast">
  {items.map((item) => <Row key={item.id} {...item} />)}
</MotionList>
```

- `duration` (ms) and `ease` (`standard`, `enter`, `exit`, `in-out`, `linear`) replace the preset's timing; `delay` waits before it plays.
- `MotionList` starts each direct child `stagger` after the previous one (`"fast"` is `--stagger`, 40 ms, or a number of ms). Children after the 8th start with the 8th.
- `as` picks the element (`div` by default; `ul` or `ol` for a list of `li`).

CSS presets need no JavaScript, so they also work from server components: import the CSS once and put the attribute on any element.

```css
@import "@kolamui/motion/styles.css";
```

```html
<section data-motion="fade-up">…</section>
<ul data-motion-list="fade-up">…</ul>
```

| Preset       | Group     | What it does                                          | Reduced motion |
| ------------ | --------- | ----------------------------------------------------- | -------------- |
| `fade`       | Enter     | Opacity only (`--duration-base`, `--ease-enter`)      | fade           |
| `fade-up`    | Enter     | Rises 12 px while it fades in (`--duration-base`)     | fade           |
| `pop`        | Enter     | Scales up on `--spring-bouncy` with a small overshoot | fade           |
| `pulse-ring` | Attention | Loops a fading ring every 1.6 s (`--duration-loop`)   | final frame    |
| `shimmer`    | Attention | Loops a sheen every 1.6 s (`--duration-loop`, linear) | final frame    |

`pop` is a JavaScript preset: Motion (motion.dev) runs it and loads the first time one plays, so pages that use only CSS presets never download it.

## Reduced motion

When the system asks for reduced motion, every preset plays its reduced form: movement becomes a fade at `--duration-fast` (120 ms), a loop stops still on its final frame, and a spring doesn't run, so the element is at its end state at once. Kolam spinners keep turning, three times slower.

```tsx
<MotionConfig reducedMotion="always">…</MotionConfig>;
```

`MotionConfig` sets the rule for everything inside it: `user` (default) follows the system setting, `always` reduces motion whatever the system says, and `never` ignores it (for kiosks and demos only). `always` wins over `never`. `useReducedMotion()` returns `true` where motion is reduced. Kolam components and the `motion-reduce:` and `motion-safe:` Tailwind variants follow the same rule.

The project's rule is `motion.reducedMotion` in `kolam.json` (`"user"` by default); `kolam add motion` writes it into `components/motion.tsx`. `"never"` makes presets play normally whatever the system says, for kiosks and demos only.

## Licence

MIT
