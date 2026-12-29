# @kolamui/motion

Kolam's motion: presets built on the motion tokens, the `Motion` and `MotionList` wrappers and one reduced-motion rule, so your own UI moves with the same timing as Kolam components.

> Kolam is in public preview. Until 1.0, a minor release may change how something works; see the [changelog](https://kolamui.com/changelog).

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
| `slide-in`       | Enter     | Moves in from the side `from` names (`--duration-slow`)                       | fade            |
| `scale-in`       | Enter     | Grows from 94% while it fades in (`--duration-base`)                          | fade            |
| `pop`            | Enter     | Scales up on `--spring-bouncy` with a small overshoot                         | fade            |
| `blur-in`        | Enter     | Sharpens while it fades in (`--duration-slow`)                                | fade            |
| `reveal`         | Enter     | Uncovered from its start edge by a growing clip (`--duration-slow`)           | fade            |
| `flip-in`        | Enter     | Turns in from 90° on its horizontal axis (`--duration-slow`, 3D)              | fade            |
| `tilt-in`        | Enter     | Comes forward from a 12° tilt, 24 px lower (`--duration-slow`, 3D)            | fade            |
| `stagger-list`   | Layout    | Its children rise in 40 ms apart (`--stagger`), up to the 8th                 | fade            |
| `collapse`       | Layout    | Grows its height from nothing (`--duration-base`, `--ease-standard`)          | fade            |
| `flip`           | Layout    | Turns a card to its back face (`--duration-slower`, 3D)                       | fade, back face |
| `shake`          | Attention | Moves side to side (`--duration-slow`)                                        | nothing         |
| `wiggle`         | Attention | Turns 2° each way, twice: gentler than shake (`--duration-slow`)              | nothing         |
| `highlight`      | Attention | Flashes `--accent-subtle` behind it and fades back (`--duration-slower`)      | colour only     |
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

`slide-in` takes `from`: `inline-start` (default), `inline-end`, `top` or `bottom`; `inline-start` is the left edge in left-to-right pages and the right edge in right-to-left pages, and `reveal` likewise uncovers from the start edge. The 3D presets are seen from `--perspective-near` (600 px), hide a face turned away and fade in where the browser has no 3D transforms; `--perspective` (1000 px) is the deeper view for larger 3D effects. `highlight` suits a table row or list item whose value just changed.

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

## Move things to their new places

```tsx
import { MotionLayout } from "@kolamui/motion/layout";

<MotionLayout as="ul">
  {tasks.map((task) => (
    <li key={task.id}>{task.name}</li>
  ))}
</MotionLayout>;
```

When the children of a `MotionLayout` change order, they slide to their new places on `--spring-gentle` instead of jumping.

With an `id` it joins two elements, such as the image on a card and the image in its dialog. When the second one comes onto the page, the first moves and resizes into it; when it goes, or its dialog starts to close, it moves back. If the first is no longer on the page, the dialog leaves as it does by itself.

```tsx
<MotionLayout id="post-42">
  <img src={post.image} alt={post.alt} />
</MotionLayout>;
```

Give each pair an id of its own: one used by more elements logs a warning in development. Moves use transforms alone, Motion loads only for them, and with reduced motion everything is in place at once. The `card-to-dialog` effect (`npx kolamui add card-to-dialog`) is a whole card and dialog joined this way.

## Move with the scroll

```tsx
import { Parallax } from "@kolamui/motion/scroll";

<Parallax speed={0.5}>
  <img src="/hills.webp" alt="Hills at dawn" />
</Parallax>;
```

`Parallax` moves a layer slower than the page: at `speed` 0.5 it moves half as fast as the scroll, at 0 it stands still in the view, and below 0 it goes the other way (−1 to 1). It is in its own place in the middle of the view. Only `transform` changes. With reduced motion it rests, and so it does on touch screens under 640 px wide.

`playOnScroll(track, moves)`, from the same entry, ties your own keyframes to how far an element has gone through the view; the scroll effects (`scroll-grow`, `scroll-cards`, `scroll-tilt` and others) are built on it. It runs on the browser's scroll timeline, and on a scroll listener with the same result where there is none.

## Play on scroll

```tsx
<Motion preset="fade-up" trigger="in-view">
  <Card>…</Card>
</Motion>;
```

With `trigger="in-view"` the preset plays when `amount` of the element (0 to 1, `0.25` by default) scrolls into view; a `MotionList` staggers its items in then. It plays once, or each time it comes back with `once={false}`. An element already in view plays straight away. Every element on the page shares one IntersectionObserver.

Content waits hidden only once the page has hydrated, so server-rendered pages, printed pages and pages whose JavaScript fails to load show everything.

## Roll a number

```tsx
const ref = useRef<HTMLSpanElement>(null);
const shown = useNumberRoll(installs, ref);

<span ref={ref} className="tabular-nums">
  {Math.round(shown)}
</span>;
```

`useNumberRoll` returns the number to show while a value changes: it rolls from the number on show to the new value over `--duration-tick` (600 ms) with `--ease-standard`, read from the element. `from` sets the number shown first, and `paused` holds it where it is (off screen, say) until it can roll on. With reduced motion it jumps straight to the new value. The `number-roll` effect (`npx kolamui add number-roll`) uses it and has screen readers hear only the final number.

## Page changes

`KolamWipe`, from `@kolamui/motion/transition`, plays a page change with the kolam line: when a link to another page of the site is followed, a panel in the foreground colour, the kolam line on it, crosses the page and uncovers the next one in `--duration-page` (640 ms). With reduced motion the pages cross-fade in `--duration-fast` (120 ms) instead. Wrap the layout that holds your pages in it and pass the current path as `routeKey`, so it knows when the new page shows.

In the Next.js App Router, read the path in a client component and use it in the root layout:

```tsx
// app/page-wipe.tsx
"use client";
import { KolamWipe } from "@kolamui/motion/transition";
import { usePathname } from "next/navigation";

export function PageWipe({ children }: { children: React.ReactNode }) {
  return <KolamWipe routeKey={usePathname()}>{children}</KolamWipe>;
}

// app/layout.tsx
<body>
  <PageWipe>{children}</PageWipe>
</body>;
```

In React Router, wrap the layout route's outlet:

```tsx
import { KolamWipe } from "@kolamui/motion/transition";
import { Outlet, useLocation } from "react-router";

export default function Layout() {
  return (
    <KolamWipe routeKey={useLocation().pathname}>
      <Outlet />
    </KolamWipe>
  );
}
```

The wipe uses the View Transitions API, which holds the old page on screen until the new one is ready. In a browser without it, the panel covers the new page as it arrives and slides away. Only a plain click on a link to another page of the same site plays it: a click with a modifier key, a link that opens a new tab or downloads, and a jump within the page are left alone. A page that takes longer than 3 seconds to show skips the wipe, so it never adds to a wait. Without `routeKey`, the wipe watches the address after a link is followed instead.

`KolamWipe` is one style of `PageTransition`, which wraps a layout in the same way:

```tsx
import { PageTransition } from "@kolamui/motion/transition";

<PageTransition style="slide" routeKey={path}>
  {children}
</PageTransition>;
```

| `style`          | The page change                                                           |
| ---------------- | ------------------------------------------------------------------------- |
| `fade` (default) | The old page fades out and the new one fades in.                          |
| `slide`          | The new page slides in over the old one, in the direction the page reads. |
| `wipe`           | A slanted edge uncovers the new page.                                     |
| `iris`           | The new page opens in a circle from the link that was followed.           |
| `kolam`          | The panel with the kolam line, the same as `KolamWipe`.                   |

Every style takes `--duration-page` and is a `--duration-fast` fade with reduced motion. In a browser without view transitions the pages switch with nothing in between, except `kolam`, whose panel slides off the new page. Links play the transition; the back button and a route changed from code show the new page at once.

## Make your own preset

`npx kolamui motion new drop-in` adds a preset of your own that works like the built-in ones. It writes two files into your `lib` folder and imports the CSS into your stylesheet:

- `lib/motion/drop-in.css`: the keyframes, played on the motion tokens (so the preset follows the motion scheme), and its reduced-motion form, a fade at `--duration-fast`.
- `lib/motion/drop-in.ts`: `defineMotionPreset({ name: "drop-in", reduced: "fade" })`, and the name's type, so your editor offers `drop-in` next to the built-in names.

Shape the movement in the keyframes, import the `.ts` file once where your app starts, then use it:

```tsx
import "@/lib/motion/drop-in";

<Motion preset="drop-in">
  <Toast />
</Motion>;
```

`duration`, `ease`, `delay`, `trigger` and `MotionList` work as they do for a built-in preset. `reduced` is required: `"fade"` for a short fade, or `"none"` to play nothing and leave the element where it is.

A spring preset needs no CSS file. It starts from `from` (`opacity`, `scale`, `x`, `y` and `rotate`) and settles on `--spring-snappy`, `--spring-gentle` or `--spring-bouncy`, like `pop`; Motion loads only when it plays:

```ts
defineMotionPreset({
  name: "wobble",
  spring: "bouncy",
  from: { scale: 0.9 },
  reduced: "fade",
});
```

`npx kolamui check` reads the presets in `lib/motion`. A preset with no reduced-motion form, or with a built-in preset's name, fails it; a raw duration such as `300ms` warns and names the nearest token. To share a preset, publish it as a registry item of kind `motion-preset`: `kolam add` writes the same two files and imports the CSS.

## Component effects

A component effect adds behaviour to every component of a kind from outside, so the component's own file doesn't change. `npx kolamui add ripple` adds the first one: ink that spreads from where a button is pressed. It writes `lib/effects/ripple.ts` and `lib/effects/ripple.css`, imports the CSS into your stylesheet, and prints the line to add:

```tsx
import { ThemeProvider } from "@/components/ui/theme-provider";
import { ripple } from "@/lib/effects/ripple";

<ThemeProvider effects={[ripple]}>{children}</ThemeProvider>;
```

`ThemeProvider` installs each effect once, keeps it running across re-renders, and cleans it up when it leaves `effects` or the provider unmounts. Nothing runs on the server.

Two more are made for the Glass look and draw nothing in any other look, in high contrast or with reduced transparency. `npx kolamui add glass-refraction` bends the backdrop at the edge of glass dialogs, Select popups, `data-chrome` headers and `data-float` toolbars, like the rim of a lens; it runs in Chromium browsers, and Safari and Firefox keep frosted glass. `npx kolamui add specular` puts a soft white light on glass layers and cards that follows the pointer, and rests at the top-left edge with reduced motion.

Make your own with `defineEffect()`. `install` starts the effect and returns the function that stops it; find components by their `data-slot`, and listen on the document so components added later are covered too:

```ts
import { defineEffect } from "@kolamui/motion";

export const pressLog = defineEffect({
  id: "press-log",
  name: "Press log",
  description: "Logs every button press.",
  reducedMotion: "none",
  install() {
    const onPress = (event: PointerEvent) => {
      if ((event.target as Element).closest('[data-slot="button"]')) console.log("pressed");
    };
    document.addEventListener("pointerdown", onPress);
    return () => document.removeEventListener("pointerdown", onPress);
  },
});
```

`reducedMotion` is required: `"none"` when the effect plays nothing with reduced motion, or `"still"` when it holds a still form. `engines` (`"chromium"`, `"gecko"`, `"webkit"`) names the browser engines an effect needs when it doesn't run in all of them.

`npx kolamui check` reads the effects in `lib/effects` and warns when no component in the project has any of the `data-slot` names an effect looks for, since it then does nothing. To share an effect, publish it as a registry item of kind `effect`, with the `data-slot` names it looks for in `targets` and its reduced-motion form in `reducedMotion`.

## Reduced motion

When the system asks for reduced motion, every preset plays its reduced form: movement becomes a fade at `--duration-fast` (120 ms), `shake` and `wiggle` play nothing (the element stays where it is), `highlight` keeps its colour flash, a loop stops still on its final frame, and a spring doesn't run, so the element is at its end state at once. Kolam spinners keep turning, three times slower.

```tsx
<MotionConfig reducedMotion="always">…</MotionConfig>;
```

`MotionConfig` sets the rule for everything inside it: `user` (default) follows the system setting, `always` reduces motion whatever the system says, and `never` ignores it (for kiosks and demos only). `always` wins over `never`. `useReducedMotion()` returns `true` where motion is reduced. Kolam components and the `motion-reduce:` and `motion-safe:` Tailwind variants follow the same rule.

The project's rule is `motion.reducedMotion` in `kolam.json` (`"user"` by default); `kolam add motion` writes it into `components/motion.tsx`. `"never"` makes presets play normally whatever the system says, for kiosks and demos only.

## Licence

MIT
