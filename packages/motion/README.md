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

| Preset           | Group     | What it does                                                                  | Reduced motion  |
| ---------------- | --------- | ----------------------------------------------------------------------------- | --------------- |
| `fade`           | Enter     | Opacity only (`--duration-base`, `--ease-enter`)                              | fade            |
| `fade-up`        | Enter     | Rises 12 px while it fades in (`--duration-base`)                             | fade            |
| `slide-in-right` | Enter     | Moves in from the right edge, in either direction (`--duration-slow`)         | fade            |
| `scale-in`       | Enter     | Grows from 94% while it fades in (`--duration-base`)                          | fade            |
| `pop`            | Enter     | Scales up on `--spring-bouncy` with a small overshoot                         | fade            |
| `blur-in`        | Enter     | Sharpens while it fades in (`--duration-slow`)                                | fade            |
| `stagger-list`   | Layout    | Its children rise in 40 ms apart (`--stagger`), up to the 8th                 | fade            |
| `collapse`       | Layout    | Grows its height from nothing (`--duration-base`, `--ease-standard`)          | fade            |
| `flip`           | Layout    | Turns a card to its back face (`--duration-slower`, `--perspective-near`)     | fade, back face |
| `shake`          | Attention | Moves side to side (`--duration-slow`)                                        | fade            |
| `pulse-ring`     | Attention | Loops a fading ring every 1.6 s (`--duration-loop`)                           | final frame     |
| `shimmer`        | Attention | Loops a sheen every 1.6 s (`--duration-loop`, linear)                         | final frame     |
| `trace`          | Kolam     | Draws an SVG's lines as one line, 480 ms to 1.2 s by length (`--ease-in-out`) | fade, drawn     |

`pop` and `flip` are JavaScript presets: Motion (motion.dev) runs them and loads the first time one plays, so pages that use only CSS presets never download it.

```tsx
<Motion preset="flip">
  <Card>Front</Card>
  <Card>Back</Card>
</Motion>

<Motion preset="trace">
  <svg>…</svg>
</Motion>
```

`flip` stacks its first child (the front) and its second (the back); a face turned away is hidden, so text never shows mirrored. `trace` draws every line of the SVG inside it, one after another, a millisecond per pixel of length; with only the CSS, give each line `pathLength="1"`.

## Animate things out

```tsx
import { MotionPresence } from "@kolamui/motion/presence";

<MotionPresence>
  {open && (
    <Motion key="toast" preset="fade-up" exit="fade-out">
      <Toast title="Theme published" />
    </Motion>
  )}
</MotionPresence>;
```

Inside `MotionPresence`, a child removed with an `exit` preset stays on the page while its exit plays, then leaves the DOM. From the moment its exit starts it is `aria-hidden` and `inert`. Added back mid-exit (the same `key`), it turns round from where it is.

| Preset      | What it does                                                                           | Reduced motion |
| ----------- | -------------------------------------------------------------------------------------- | -------------- |
| `fade-out`  | Fades away (`--duration-base` less 25%: 150 ms)                                        | fade out       |
| `scale-out` | Shrinks to 94% while it fades (150 ms)                                                 | fade out       |
| `slide-out` | Leaves toward `to`: `inline-end` (default), `inline-start`, `top` or `bottom` (240 ms) | fade out       |

Exits take 25% less time than the matching enter and use `--ease-exit`; a `duration` given for the enter shortens the exit too. `inline-end` is the right edge in left-to-right pages and the left edge in right-to-left pages. With reduced motion every exit is a fade at `--duration-fast`.

A `MotionList` with `exit` inside a `MotionPresence` does the same for each child it loses. Children removed together leave together, and the ones below then move up on `--spring-gentle`; Motion loads for that move only, and with reduced motion they are in place at once.

```tsx
<MotionPresence>
  <MotionList as="ul" preset="fade-up" exit="fade-out">
    {rows.map((row) => (
      <li key={row.id}>{row.name}</li>
    ))}
  </MotionList>
</MotionPresence>;
```

Outside a `MotionPresence` nothing waits for an exit, so the element leaves at once; in development a warning says so. `MotionPresence` comes from its own entry, `@kolamui/motion/presence`, so apps that never animate an exit don't carry it.

## Play on scroll

```tsx
<Motion preset="fade-up" trigger="in-view">
  <Card>…</Card>
</Motion>;
```

With `trigger="in-view"` the preset plays when `amount` of the element (0 to 1, `0.25` by default) scrolls into view; a `MotionList` staggers its items in then. It plays once, or each time it comes back with `once={false}`. An element already in view plays straight away. Every element on the page shares one IntersectionObserver.

Content waits hidden only once the page has hydrated, so server-rendered pages, printed pages and pages whose JavaScript fails to load show everything.

## Reduced motion

When the system asks for reduced motion, every preset plays its reduced form: movement becomes a fade at `--duration-fast` (120 ms), a loop stops still on its final frame, and a spring doesn't run, so the element is at its end state at once. Kolam spinners keep turning, three times slower.

```tsx
<MotionConfig reducedMotion="always">…</MotionConfig>;
```

`MotionConfig` sets the rule for everything inside it: `user` (default) follows the system setting, `always` reduces motion whatever the system says, and `never` ignores it (for kiosks and demos only). `always` wins over `never`. `useReducedMotion()` returns `true` where motion is reduced. Kolam components and the `motion-reduce:` and `motion-safe:` Tailwind variants follow the same rule.

The project's rule is `motion.reducedMotion` in `kolam.json` (`"user"` by default); `kolam add motion` writes it into `components/motion.tsx`. `"never"` makes presets play normally whatever the system says, for kiosks and demos only.

## Licence

MIT
