# @internal/ui

The source of Kolam's core components. It never ships as an npm package: `pnpm registry:build` turns each component folder into a registry item that `kolam add` installs as source.

## A component folder

Each component is one folder in `src/`, named after its registry item (kebab-case).

| File                        | What it holds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `base-ui.tsx`               | The Base UI implementation (`@base-ui/react`).                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `radix.tsx`                 | The Radix implementation (`radix-ui`). Left out for Base UI-only items: autocomplete, combobox, number-field, meter, phone-input, time-zone-select, date-range-picker.                                                                                                                                                                                                                                                                                                                           |
| `<name>.tsx`                | Instead of the two files above, for a component that uses no primitive (button, badge, card, kbd, …). It serves both primitives.                                                                                                                                                                                                                                                                                                                                                                 |
| `styles.ts`                 | The `tailwind-variants` styles and the props types, shared by both implementations.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `index.ts`                  | Exports the component. With two implementations: `implementations = { "base-ui": …, radix: … }` and the picked component via `pickPrimitive(implementations)` from `../primitives`.                                                                                                                                                                                                                                                                                                              |
| `item.json`                 | Registry metadata: `name`, `kind: "component"`, `version` (0.x until the item is stable), `status` (`internal` until a wave release makes it `preview`), `title`, `summary`, `packages`, `primitivePackages` (`{ "base-ui": ["@base-ui/react"], "radix": ["radix-ui"] }`), `uses` (other items it imports), `meta` (`category` on the component index and search `keywords`), `accessibility` (the docs page's accessibility notes) and optionally `examples` (the order of the extra examples). |
| `<name>.demo.tsx`           | Exports `<Pascal>Demo`: a realistic example, used by previews and the axe checks.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `<name>.<example>.demo.tsx` | Optional. Exports `<Pascal><Example>Demo`: one more example on the docs page, served at `/preview/<name>?example=<example>`.                                                                                                                                                                                                                                                                                                                                                                     |
| `<name>.states.tsx`         | Exports `<Pascal>States`: every state on the component's spec sheet, each in a labelled panel. Forced states use `data-state-hover`, `data-state-focus` and `data-state-pressed` on the element; the states app turns them into the matching Tailwind variant.                                                                                                                                                                                                                                   |
| `<name>.test.tsx`           | One suite over every implementation: `describe.each(eachPrimitive(implementations))`. Roles, names, keyboard, behaviour and `axe`.                                                                                                                                                                                                                                                                                                                                                               |

After adding or removing a folder or an example, run `pnpm --filter @internal/ui index` to regenerate `src/names.ts`, `src/demos.ts`, `src/states.ts` and `src/examples.ts`.

## A lib folder

Plain modules that components share, such as the `recurrence` engine, live in `lib/<name>/`: `<name>.ts`, its tests and an `item.json` with `kind: "lib"` (no primitives, no demo). `kolam add` installs them into the project's lib folder (`@/lib/<name>`). A component imports one as `../../lib/<name>/<name>` and lists `<name>` in `uses`; the build points the import at `@/lib/<name>`.

## A template folder

A template is a whole app: its pages, in `templates/<name>/`. `npx kolamui init -t <name>` starts an app from it and `npx kolamui add <name>` adds it to one. The registry build (`packages/registry-build/src/template-items.ts`) turns the folder into an item of kind `template` and stops, naming the template, when one of these rules is broken.

| File                                   | What it holds                                                                                                                                                                                                               | Installs into                             |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `item.json`                            | `kind: "template"`, `uses` (every block, component and lib module it imports) and `meta`: `category` (`dashboards`, `business`, `commerce`, `communication`, `consumer`, `marketing` or `content`), `stack` and `thumbnail` | —                                         |
| `shared/`                              | The parts and data both frameworks' pages use. It imports nothing from a framework                                                                                                                                          | `components/templates/<name>/`            |
| `content/`                             | MDX files the pages read, such as posts. A Vite page finds them with `import.meta.glob("../../content/posts/*.mdx")`, which the build points at the project's folder                                                        | `content/` at the top of the project      |
| `next/app/`                            | App Router files at the paths of their routes: `products/[slug]/page.tsx`                                                                                                                                                   | the app folder, `app/` or `src/app/`      |
| `vite/routes.tsx`                      | `export const routes: RouteObject[]`, one flat object a route: `{ path: "/products/:slug", Component: StoreProduct }`. Each component is a default import from `./pages/<name>/`, named after the template                  | its objects are added to `src/routes.tsx` |
| `vite/pages/<name>/`                   | The pages those routes show, one default export each                                                                                                                                                                        | `src/pages/<name>/`                       |
| `next/components/`, `vite/components/` | Parts only one framework needs, such as the shell that hands links to its router                                                                                                                                            | `components/templates/<name>/`            |

- Both frameworks have the same routes; the build compares them and publishes the list as `meta.routes`.
- Import blocks, components and lib modules by relative path (`../../../blocks/storefront-01/storefront-01`); the build points them at the project's aliases.
- Blocks link with plain `<a href>`s. Wrap the pages in `lib/app-links`, which hands those links to the router, and take the Vite app's base from `useHref("/")`, so the template also runs under `/templates/<name>/preview` on the site.
- Vite pages use hooks (`useParams`, `useNavigate`, `useSearchParams`) and a `<title>`; no loaders, actions or `ScrollRestoration`, which need the app's own router object.
- A template that needs a Vite plugin puts a module that makes it, as its default export, in `vite/components/` and names it in `meta.vitePlugins`. `addVitePlugins` of `@kolamui/registry` adds it to the project's `vite.config.ts`.
- To show it on the site, add a line to `apps/site/src/components/templates/template-views.tsx`.

## Rules every component follows

- **Props** match `reference/props.d.ts` in name and type; `test/props.test.ts` checks it. Radix may differ only where the reference says: `render` (Base UI) vs `asChild` (Radix) for custom triggers, `onClick` vs `onSelect` for menu items, slider values.
- **Tokens only.** Colours, radii and durations come from tokens through Tailwind (`bg-surface`, `text-muted-foreground`, `border-input`, `rounded-control`, `duration-(--duration-fast)`, `ease-standard`). `pnpm check:tokens` fails on a raw colour, px radius or ms duration.
- **Shared system.** Import heights, focus, invalid and disabled styles from `../../system/control` (`controlHeight`, `touchTarget`, `focusRing`, `fieldFocus`, `invalidField`, `disabledControl`); the build inlines them into the installed file.
- **Corners:** controls `rounded-control`, badges and menu items `rounded-badge`, overlays `rounded-overlay`, cards `rounded-card`; avatars, switches and status dots `rounded-full`. Overlays keep `shadow-overlay`.
- **Class strings are literal.** Tailwind finds classes by scanning text, so never build a class name from a template (`rounded-${x}`).
- **Accessible names and keyboard paths** as the spec sheet lists them. Every demo passes axe in light, dark and high contrast with both primitives (`pnpm check:a11y`).
- **Touch targets.** On phone layouts and under `pointer: coarse` every interactive part takes taps across at least 44 × 44 px: give controls `touchTarget`, and small parts inside a control (a remove button, a thumb, a field's icon button) `touchHitArea` plus a position. Neighbouring parts need 44 px between their centres; grow them on touch (`pointer-coarse:`) when they don't. `pnpm check:a11y` measures every demo at 375 px with a coarse pointer; only links inside running text are exempt.
- **One focus, size and disabled system.** `apps/site/e2e/support/component-system.ts` says which parts of each component are controls, badges, overlays or cards, and which take a size. Add a row for a new component; the cross-component e2e checks its heights, corners, focus and disabled state from it.
- **`"use client"`** at the top of files that use state, effects, context or event handlers.
- Demo icons come from `demo/icons.tsx`; components never depend on an icon library.

## Review checklist: status is never colour alone

Check these in review for any component that shows a status (success, warning, danger, info, progress, presence, a step's state, a field's error). `test/nfr-a11y-08.test.tsx` covers the badge, alert, toast, meter, progress, stepper and avatar presence.

- [ ] Every status shows a word (the badge's label, the alert or toast title, the meter's level text) or an icon (the alert and toast icons, the tick or "!" on a step) as well as its colour.
- [ ] A dot or swatch that carries meaning sits next to a word, or has a distinct shape per state.
- [ ] Errors show an icon and a sentence, not only a red border.
- [ ] The words are visible, not only read out: `aria-label` alone doesn't count.
- [ ] The state still reads in high contrast and in greyscale.

## Commands

| Command                             | Does                                       |
| ----------------------------------- | ------------------------------------------ |
| `pnpm --filter @internal/ui index`  | regenerates the component lists            |
| `pnpm --filter @internal/ui test`   | unit, layout and props tests               |
| `pnpm --filter @internal/ui states` | serves `/states/<name>` in light and dark  |
| `pnpm visual:update` (repo root)    | regenerates the visual baselines in Docker |
