# Testing helpers (private)

Helpers shared by the test suites, and the fixture apps the CLI end-to-end tests install into:

- `fixtures/next-app`: a plain Next.js App Router project.
- `fixtures/vite-app`: a plain Vite + React Router project.
- `shadcn-fixtures/next-app` (`shadcn-next-app`): a Next.js app built on shadcn/ui, for `kolam migrate from-shadcn`. Its `components.json`, theme CSS and components are as shadcn/ui installs them (`card.tsx` edited, `input.tsx` rewritten, `shimmer-button.tsx` from elsewhere). It sits outside the workspace and its dependencies are never installed; a nested `biome.json` keeps the repo's formatter off it so its files stay as published.

Both are TypeScript, React 19 and Tailwind 4 projects that haven't run `kolam init`. They list the font packages the default theme block imports, so a copy builds for production after init. Tests copy them with `copyFixture()` and never change the originals; `copyFixture(name, { inWorkspace: true })` puts the copy inside the repository, which a Next.js (Turbopack) build needs.
