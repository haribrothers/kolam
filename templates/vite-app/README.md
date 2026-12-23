# Kolam Vite starter

A minimal Vite app with React, React Router, Tailwind CSS 4 and TypeScript, set up for [Kolam](https://github.com/haribrothers/kolam) components.

## Requirements

- Node.js 22.12 or later
- One of pnpm, npm, Yarn or Bun

## Getting started

Install the dependencies and start the dev server with your package manager:

```sh
# pnpm
pnpm install
pnpm dev

# npm
npm install
npm run dev

# Yarn
yarn install
yarn dev

# Bun
bun install
bun run dev
```

Then open http://localhost:5173. Edit `src/pages/home.tsx` and the page updates as you save.

## Scripts

| Script      | What it does                                 |
| ----------- | -------------------------------------------- |
| `dev`       | Starts the dev server.                       |
| `build`     | Type-checks and builds the app into `dist/`. |
| `preview`   | Serves the production build locally.         |
| `typecheck` | Runs TypeScript.                             |

## Routing

Routes live in `src/routes.tsx`. `src/main.tsx` passes them to `createBrowserRouter` and renders a `RouterProvider`. To add a page, create a component in `src/pages` and add a route for it:

```tsx
{ path: "/about", Component: About }
```

When you deploy, configure your host to serve `index.html` for every path so client-side routes work on reload.

## Adding components

Kolam components are copied into your app as source files, so you own and can edit them. Add one with the Kolam CLI:

```sh
pnpm dlx kolamui@latest add button
# or: npx kolamui@latest add button
# or: yarn dlx kolamui@latest add button
# or: bunx kolamui@latest add button
```

Components land in `src/components/ui`, and you import them with the `@/` alias (for example `@/components/ui/button`).

## Project files

- `kolam.json`: your Kolam settings, such as the theme, layout style, primitives, icon library, the Tailwind CSS entry file and the import aliases the CLI writes to. `rsc` is `false` because this app renders on the client only.
- `kolam.lock`: written by the CLI. It records each installed item, its version, where it came from and a hash of every file it wrote, so the CLI can update items without overwriting your edits. Commit it, and don't edit it by hand.
- `src/lib/utils.ts`: the `cn()` helper components join their class names with.
- `src/index.css`: the Tailwind CSS entry file, with the tokens of the Kolam theme. Change them with `npx kolamui theme add <theme>`.

## Learn more

- [Kolam on GitHub](https://github.com/haribrothers/kolam)
- [Vite documentation](https://vite.dev/guide/)
- [React Router documentation](https://reactrouter.com/start/data/installation)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
