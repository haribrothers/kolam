# Testing helpers (private)

Helpers shared by the test suites, and the fixture apps the CLI end-to-end tests install into:

- `fixtures/next-app`: a plain Next.js App Router project.
- `fixtures/vite-app`: a plain Vite + React Router project.

Both are TypeScript, React 19 and Tailwind 4 projects that haven't run `kolam init`. Tests copy them with `copyFixture()` and never change the originals.
