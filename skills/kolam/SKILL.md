---

name: kolam
description: Use when you add, style, theme or update UI in a project that has a kolam.json. Covers the kolam CLI, theme tokens instead of raw values, Base UI or Radix, kolam.json and the Kolam MCP tools.
---

# Kolam

This project uses Kolam UI. Kolam components, blocks and themes are source files the project owns: the `kolam` CLI copies them in, adapts them to `kolam.json`, and later merges upstream changes with local edits. Work with the CLI and the tokens instead of writing components or colours by hand.

## Before you change UI

1. Read `kolam.json`. It decides the primitives (`primitives`: `base-ui` or `radix`), the layout style (`style`), the theme (`theme`), the icon library (`iconLibrary`), where files go (`aliases.ui`, `aliases.components`, `aliases.lib`) and which CSS file holds the theme (`tailwind.css`).
2. Look for an existing item before you build one: `npx kolamui search <words>` (or the `kolam_search` tool).
3. Read the item before you use it: its props, usage example, dependencies and accessibility notes come with `kolam_get_item`, or from its docs page.

## Add items with the CLI

- Add components, blocks and templates with `npx kolamui add <name>`. It installs what the item uses, follows `kolam.json`, backs up what it changes in `.kolam/backup` and records versions in `kolam.lock`.
- Never paste a Kolam component from somewhere else and never rewrite one from memory; add it.
- Items from other registries use their scope: `npx kolamui add @acme/data-card`. A scope must be listed in `registries` in `kolam.json`.
- When the CLI reports a conflict with local edits, show it to the person and let them choose. Only then run again with `--prefer yours` or `--prefer registry`.
- When an item from another registry wants npm packages, ask the person before you pass `--allow-packages`.

## Style with tokens, never raw values

- Colours come from token classes: `bg-background`, `bg-surface`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary text-primary-foreground`, `bg-accent`, `text-danger-text`. Never write hex, `rgb()`, `oklch()` or palette classes such as `bg-blue-500` or `text-gray-600`.
- Corners use `rounded-control`, `rounded-card`, `rounded-overlay`, `rounded-badge` (or `rounded-sm` to `rounded-3xl`, `rounded-full`). Never `rounded-[6px]`.
- Motion uses the duration tokens: `duration-(--duration-fast)`, `duration-(--duration-base)`, with `ease-standard`. Never `duration-200` or `300ms`.
- Sizes for controls and icons have tokens too: `h-control`, `size-icon-sm`, `p-card-padding`.
- More in `references/tokens.md`.

## Base UI or Radix

`kolam.json` `primitives` picks one, and every component installs for it. Don't mix them, don't import `@base-ui/react` in a Radix project or `radix-ui` in a Base UI one. To switch the whole project, run `npx kolamui migrate primitives --to radix` (or `--to base-ui`). See `references/primitives.md`.

## Themes

- The theme lives between `/* kolam:theme … */` and `/* kolam:theme end */` in the `tailwind.css` file. Don't edit it by hand.
- Change it with `npx kolamui theme add <id>` (or `kolam_apply_theme`). See the ids with `npx kolamui theme list`.
- For one part of a page, `npx kolamui theme add <id> --scoped` adds a block that applies inside `data-theme="<id>"`.

## Keep installed items healthy

- Before you edit an installed component, check `npx kolamui diff <name>` for upstream changes.
- `npx kolamui update` takes newer versions and keeps local edits with a 3-way merge.
- `npx kolamui restore` puts back the last backup; `npx kolamui remove <name>` deletes an item after a backup.
- When something looks wrong, run `npx kolamui doctor`.
- After UI work, run the `kolam_audit` tool to catch raw colours, icon buttons without labels and installed items nothing uses.

## Accessibility

Kolam components handle focus, keyboard and ARIA. Keep it that way: give icon-only buttons an `aria-label`, keep visible labels on form fields (`Field` and `Label`), and never remove focus rings.

## References

- `references/cli.md`: every command and when to use it.
- `references/tokens.md`: token classes by purpose.
- `references/primitives.md`: Base UI and Radix differences.
- `references/kolam-json.md`: every `kolam.json` key.
- `references/mcp.md`: the MCP tools and how to use them safely.
