# Kolam

Kolam is an open-source React UI kit you copy into your app, theme and own. The `kolam` CLI adds each component to your project as source, so you can read it, change it and still merge later updates.

> **Kolam is in public preview.** You can install and use it today. Until 1.0, a minor release may change how something works; the [changelog](https://kolamui.com/changelog) says what changed and what to do.

## Start

You need Node 22 or later, React 19 and Tailwind CSS 4. In a Next.js, Vite or React Router project:

```sh
npx kolamui init
npx kolamui add button dialog
```

Then import a component from your own code:

```tsx
import { Button } from "@/components/ui/button";

export function Save() {
  return <Button>Save</Button>;
}
```

The [installation guide](https://kolamui.com/docs/installation) covers each framework and setting up by hand.

## What you get

- **Components** for forms, overlays, navigation, data and chat, built on Base UI or Radix.
- **Tables and charts** that follow your theme.
- **Motion**: backgrounds, text effects, cards and carousels. Every one holds still for people who ask their device for less movement.
- **Blocks and templates**: whole sections, such as sign-in, pricing and chat, and complete starting apps.
- **Themes** made of design tokens, in light, dark and high contrast.
- **Icons** from the pack you choose. One command changes them all.

## Updates

```sh
npx kolamui diff      # see which components have a newer version
npx kolamui update    # merge it with your own edits
```

## Help and ideas

Ask a question or report a bug in [issues](https://github.com/haribrothers/kolam/issues). To work on Kolam itself, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)
